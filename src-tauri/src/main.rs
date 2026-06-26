#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod db;
mod models;

use db::Database;
use tauri::Manager;

#[tauri::command]
fn get_companies(db: tauri::State<Database>) -> Result<Vec<models::Company>, String> {
    db.get_companies().map_err(|e| e.to_string())
}

#[tauri::command]
fn create_company(db: tauri::State<Database>, data: models::CompanyInput) -> Result<models::Company, String> {
    db.create_company(data).map_err(|e| e.to_string())
}

#[tauri::command]
fn update_company(db: tauri::State<Database>, id: i64, data: models::CompanyInput) -> Result<models::Company, String> {
    db.update_company(id, data).map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_company(db: tauri::State<Database>, id: i64) -> Result<serde_json::Value, String> {
    db.delete_company(id).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_clients(db: tauri::State<Database>) -> Result<Vec<models::Client>, String> {
    db.get_clients().map_err(|e| e.to_string())
}

#[tauri::command]
fn create_client(db: tauri::State<Database>, data: models::ClientInput) -> Result<models::Client, String> {
    db.create_client(data).map_err(|e| e.to_string())
}

#[tauri::command]
fn update_client(db: tauri::State<Database>, id: i64, data: models::ClientInput) -> Result<models::Client, String> {
    db.update_client(id, data).map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_client(db: tauri::State<Database>, id: i64) -> Result<serde_json::Value, String> {
    db.delete_client(id).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_products(db: tauri::State<Database>) -> Result<Vec<models::Product>, String> {
    db.get_products().map_err(|e| e.to_string())
}

#[tauri::command]
fn create_product(db: tauri::State<Database>, data: models::ProductInput) -> Result<models::Product, String> {
    db.create_product(data).map_err(|e| e.to_string())
}

#[tauri::command]
fn batch_create_products(db: tauri::State<Database>, items: Vec<models::ProductInput>) -> Result<Vec<models::Product>, String> {
    db.batch_create_products(items).map_err(|e| e.to_string())
}

#[tauri::command]
fn update_product(db: tauri::State<Database>, id: i64, data: models::ProductInput) -> Result<models::Product, String> {
    db.update_product(id, data).map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_product(db: tauri::State<Database>, id: i64) -> Result<serde_json::Value, String> {
    db.delete_product(id).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_invoices(db: tauri::State<Database>) -> Result<Vec<models::Invoice>, String> {
    db.get_invoices().map_err(|e| e.to_string())
}

#[tauri::command]
fn create_invoice(db: tauri::State<Database>, data: models::InvoiceInput) -> Result<models::Invoice, String> {
    db.create_invoice(data).map_err(|e| e.to_string())
}

#[tauri::command]
fn update_invoice(db: tauri::State<Database>, id: i64, data: models::InvoiceInput) -> Result<models::Invoice, String> {
    db.update_invoice(id, data).map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_invoice(db: tauri::State<Database>, id: i64) -> Result<serde_json::Value, String> {
    db.delete_invoice(id).map_err(|e| e.to_string())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            let app_dir = app.path().app_data_dir().expect("failed to get app data dir");
            std::fs::create_dir_all(&app_dir).expect("failed to create app data dir");
            let db_path = app_dir.join("database.db");
            let db = Database::new(db_path.to_str().unwrap()).expect("failed to initialize database");
            app.manage(db);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_companies,
            create_company,
            update_company,
            delete_company,
            get_clients,
            create_client,
            update_client,
            delete_client,
            get_products,
            create_product,
            batch_create_products,
            update_product,
            delete_product,
            get_invoices,
            create_invoice,
            update_invoice,
            delete_invoice,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
