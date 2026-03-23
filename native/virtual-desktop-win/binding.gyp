{
  "targets": [{
    "target_name": "virtual_desktop_win",
    "sources": ["virtual_desktop_win.cc"],
    "conditions": [
      ["OS=='win'", {
        "defines": ["NOMINMAX", "UNICODE", "_UNICODE"],
        "msvs_settings": {
          "VCCLCompilerTool": { "ExceptionHandling": 1 }
        },
        "libraries": ["ole32.lib", "oleaut32.lib", "user32.lib", "shell32.lib"]
      }],
      ["OS!='win'", {
        "sources": []
      }]
    ]
  }]
}
