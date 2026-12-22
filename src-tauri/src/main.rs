#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod library;

fn main() {
    tauri::Builder::default()
        .manage(library::Pending::default())
        .invoke_handler(tauri::generate_handler![library::scan, library::commit_station, library::stations, library::forget_station])
        .run(tauri::generate_context!())
        .expect("NostalGem could not start");
}
