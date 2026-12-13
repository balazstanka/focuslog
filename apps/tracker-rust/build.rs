fn main() {
    let config = slint_build::CompilerConfiguration::new().with_style("fluent".into());
    slint_build::compile_with_config("ui/app.slint", config).expect("the Slint files compile");

    if std::env::var("CARGO_CFG_TARGET_OS").is_ok_and(|system| system == "windows") {
        // Windows and every tracker show this text as the app's name.
        winresource::WindowsResource::new()
            .set("FileDescription", "Focuslog")
            .set("ProductName", "Focuslog")
            .compile()
            .expect("the Windows resources compile");
    }
}
