/**
 * SIH26001 — Node-RED Custom Settings
 * See: https://nodered.org/docs/user-guide/runtime/settings-file
 */
module.exports = {
    flowFile: "flows.json",
    flowFilePretty: true,
    uiPort: process.env.PORT || 1880,
    diagnostics: {
        enabled: true,
        ui: true,
    },
    logging: {
        console: {
            level: "info",
            metrics: false,
            audit: false,
        },
    },
    editorTheme: {
        projects: {
            enabled: false,
        },
        header: {
            title: "SIH26001 — Telemetry Pipeline",
        },
    },
};
