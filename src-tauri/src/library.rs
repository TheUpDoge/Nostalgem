// The renderer may select a folder through the OS picker or re-scan a known station.
// Neither operation accepts a path from JavaScript. Grant only individual media files.
use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use std::{fs, path::{Path, PathBuf}, sync::Mutex};
use tauri::{AppHandle, Manager, State};
use walkdir::WalkDir;

type Result<T> = std::result::Result<T, String>;
const LIMIT: usize = 500;

#[derive(Clone, Serialize, Deserialize)]
pub struct Track {
    path: String,
    duration: f64,
}

#[derive(Clone, Serialize, Deserialize)]
pub struct Station {
    id: String,
    root: String,
    audio: bool,
    name: String,
    number: u16,
    #[serde(default)]
    epoch: u64,
    tracks: Vec<Track>,
}

#[derive(Deserialize)]
pub struct Pick {
    index: usize,
    duration: f64,
}

#[derive(Default)]
pub struct Pending(Mutex<Option<(String, Station)>>);

fn db(app: &AppHandle) -> Result<Connection> {
    let dir = app.path().app_local_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let db = Connection::open(dir.join("stations.sqlite3")).map_err(|e| e.to_string())?;
    db.execute_batch("CREATE TABLE IF NOT EXISTS station (id TEXT PRIMARY KEY, manifest TEXT NOT NULL)")
        .map_err(|e| e.to_string())?;
    Ok(db)
}

fn token(db: &Connection) -> Result<String> {
    db.query_row("SELECT lower(hex(randomblob(16)))", [], |row| row.get(0)).map_err(|e| e.to_string())
}

fn supported(path: &Path, audio: bool) -> bool {
    let ext = path.extension().and_then(|s| s.to_str()).unwrap_or("").to_ascii_lowercase();
    if audio {
        matches!(ext.as_str(), "mp3" | "wav" | "m4a" | "aac" | "ogg" | "flac" | "opus")
    } else {
        matches!(ext.as_str(), "mp4" | "webm" | "m4v" | "mov")
    }
}

fn regular(path: &Path) -> bool {
    let Ok(meta) = fs::symlink_metadata(path) else { return false };
    #[cfg(windows)]
    {
        use std::os::windows::fs::MetadataExt;
        if meta.file_attributes() & 0x400 != 0 { return false; } // junctions and other reparse points
    }
    meta.is_file() || meta.is_dir()
}

fn discover(root: &Path, audio: bool) -> Result<Vec<Track>> {
    if !root.is_dir() || !regular(root) { return Err("Folder unavailable. Reconnect the drive and try again.".into()); }
    let mut tracks = Vec::new();
    for entry in WalkDir::new(root).follow_links(false).follow_root_links(false).into_iter()
        .filter_entry(|e| regular(e.path()) && (e.depth() == 0 || !e.file_name().to_string_lossy().starts_with('.')))
        .filter_map(|e| e.ok()) {
        if !entry.file_type().is_file() || !supported(entry.path(), audio) { continue; }
        let Some(path) = entry.path().to_str() else { continue };
        tracks.push(Track { path: path.to_owned(), duration: 0.0 });
        if tracks.len() > LIMIT { return Err("Choose a smaller folder (500 matching files per station).".into()); }
    }
    if tracks.is_empty() { return Err("No matching media found. Check the folder and station type.".into()); }
    Ok(tracks)
}

fn grant(app: &AppHandle, station: &mut Station) {
    let root = Path::new(&station.root);
    let scope = app.asset_protocol_scope();
    station.tracks.retain(|track| {
        let path = Path::new(&track.path);
        let Ok(relative) = path.strip_prefix(root) else { return false };
        let mut cursor = root.to_owned();
        if !regular(root) || !relative.components().all(|part| {
            if let std::path::Component::Normal(name) = part { cursor.push(name); regular(&cursor) } else { false }
        }) { return false; }
        path.is_file() && supported(path, station.audio) && scope.allow_file(path).is_ok()
    });
}

#[tauri::command]
pub async fn scan(app: AppHandle, pending: State<'_, Pending>, id: Option<String>, audio: bool)
    -> Result<Option<(String, Station)>> {
    let root = if id.is_none() {
        let Some(handle) = rfd::AsyncFileDialog::new().set_title("Choose a station folder").pick_folder().await
            else { return Ok(None) };
        Some(handle.path().to_owned())
    } else { None };
    let result = tauri::async_runtime::spawn_blocking(move || -> Result<(String, Station)> {
        let db = db(&app)?;
        let mut station: Station = if let Some(id) = id {
            let json: String = db.query_row("SELECT manifest FROM station WHERE id=?1", [id], |r| r.get(0))
                .map_err(|_| "Station is no longer available")?;
            serde_json::from_str(&json).map_err(|e| e.to_string())?
        } else {
            let root: PathBuf = root.ok_or("Choose a folder first")?;
            Station {
                id: token(&db)?, name: root.file_name().unwrap_or_default().to_string_lossy().into_owned(),
                root: root.to_str().ok_or("Unsupported folder name")?.into(),
                number: 0, epoch: 0, audio, tracks: vec![],
            }
        };
        station.tracks = discover(Path::new(&station.root), station.audio)?;
        grant(&app, &mut station);
        Ok((token(&db)?, station))
    }).await.map_err(|e| e.to_string())??;
    *pending.0.lock().map_err(|_| "Scan unavailable")? = Some(result.clone());
    Ok(Some(result))
}

fn select(station: &Station, picks: Vec<Pick>) -> Result<Vec<Track>> {
    if picks.is_empty() || picks.len() > LIMIT { return Err("Invalid track count".into()); }
    picks.into_iter().map(|p| {
        let mut t = station.tracks.get(p.index).ok_or("Invalid file index")?.clone();
        if !p.duration.is_finite() || p.duration < 1.0 { return Err("Invalid running time".into()); }
        t.duration = p.duration;
        Ok(t)
    }).collect()
}

#[tauri::command]
pub fn commit_station(app: AppHandle, pending: State<'_, Pending>, ticket: String, name: String,
                      number: u16, epoch: u64, picks: Vec<Pick>) -> Result<()> {
    if !(300..400).contains(&number) || name.trim().is_empty() || name.chars().count() > 48 {
        return Err("Check the station name or number".into());
    }
    let mut guard = pending.0.lock().map_err(|_| "Scan unavailable")?;
    let (_, source) = guard.as_ref().filter(|(key, _)| key == &ticket).ok_or("Scan expired")?;
    let mut station = source.clone();
    station.tracks = select(source, picks)?;
    station.number = number;
    station.epoch = epoch;
    station.name = name;
    let json = serde_json::to_string(&station).map_err(|e| e.to_string())?;
    db(&app)?.execute("INSERT OR REPLACE INTO station VALUES (?1,?2)", params![station.id, json])
        .map_err(|e| e.to_string())?;
    *guard = None;
    Ok(())
}

#[tauri::command]
pub async fn stations(app: AppHandle) -> Result<Vec<Station>> {
    tauri::async_runtime::spawn_blocking(move || -> Result<Vec<Station>> {
        let db = db(&app)?;
        let mut stmt = db.prepare("SELECT manifest FROM station ORDER BY id").map_err(|e| e.to_string())?;
        let rows = stmt.query_map([], |r| r.get::<_, String>(0)).map_err(|e| e.to_string())?;
        let mut result = Vec::new();
        for row in rows {
            let mut station: Station = serde_json::from_str(&row.map_err(|e| e.to_string())?).map_err(|e| e.to_string())?;
            grant(&app, &mut station);
            result.push(station);
        }
        Ok(result)
    }).await.map_err(|e| e.to_string())?
}

#[tauri::command]
pub fn forget_station(app: AppHandle, id: String) -> Result<()> {
    db(&app)?.execute("DELETE FROM station WHERE id=?1", [id]).map_err(|e| e.to_string())?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn playlists_only_select_scanned_files_and_preserve_order() {
        let src = Station {
            id: "demo".into(), name: "Demo".into(), audio: false, epoch: 1234,
            number: 300, root: "media".into(),
            tracks: ["a.mp4", "b.mp4"].iter().map(|p| Track {
                path: p.to_string(), duration: 0.0
            }).collect(),
        };
        assert!(select(&src, vec![Pick { index: 2, duration: 12.0 }]).is_err());
        assert!(select(&src, vec![Pick { index: 1, duration: f64::NAN }]).is_err());
        let mut saved = src.clone();
        saved.tracks = select(&src, vec![Pick { index: 1, duration: 12.5 },
                                          Pick { index: 0, duration: 60.0 }]).unwrap();
        let db = Connection::open_in_memory().unwrap();
        db.execute_batch("CREATE TABLE station (id TEXT PRIMARY KEY, manifest TEXT NOT NULL)").unwrap();
        db.execute("INSERT INTO station VALUES (?1,?2)", params![saved.id,serde_json::to_string(&saved).unwrap()]).unwrap();
        let data: String = db.query_row("SELECT manifest FROM station", [], |row| row.get(0)).unwrap();
        let restored: Station = serde_json::from_str(&data).unwrap();
        assert_eq!(restored.tracks[0].path, "b.mp4");
        assert_eq!(restored.tracks[0].duration, 12.5);
        assert_eq!(restored.epoch, 1234);
    }

    #[test]
    fn discovery_is_recursive_and_separates_radio() {
        let dir = std::env::temp_dir().join(format!("ng-test-{}", std::process::id()));
        fs::create_dir_all(dir.join("season")).unwrap();
        for f in ["season/one.MP4", "two.mp3", "ignore.txt", ".three.webm"] {
            fs::write(dir.join(f), b"fixture").unwrap();
        }
        let videos = discover(&dir, false).unwrap();
        assert_eq!(videos.len(), 1);
        assert!(videos[0].path.ends_with("one.MP4"));
        let audio = discover(&dir, true).unwrap();
        assert_eq!(audio.len(), 1);
        assert!(audio[0].path.ends_with("two.mp3"));
        fs::remove_dir_all(dir).unwrap();
    }
}
