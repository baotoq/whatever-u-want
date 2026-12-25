import { writeFileSync } from "node:fs";

const [address, out] = process.argv.slice(2);
if (!address || !out) {
  console.error("usage: node scripts/build-shortcut.mjs https://<app> <unsigned.shortcut>");
  process.exit(1);
}

const keyId = "6F0E6B7A-5B0C-4C52-9C40-0B6D7A3C1E01";
const answerId = "6F0E6B7A-5B0C-4C52-9C40-0B6D7A3C1E02";

const text = (string, attachmentsByRange = {}) => ({
  Value: { string, attachmentsByRange },
  WFSerializationType: "WFTextTokenString",
});
const variable = (attachment) => text("\uFFFC", { "{0, 1}": attachment });
const outputOf = (OutputUUID, OutputName) => variable({ Type: "ActionOutput", OutputUUID, OutputName });
const action = (name, parameters) => ({
  WFWorkflowActionIdentifier: `is.workflow.actions.${name}`,
  WFWorkflowActionParameters: parameters,
});
const field = (name, value) => ({ WFItemType: 0, WFKey: text(name), WFValue: value });

const workflow = {
  WFWorkflowClientVersion: "1306.1",
  WFWorkflowMinimumClientVersion: 900,
  WFWorkflowMinimumClientVersionString: "900",
  WFWorkflowIcon: { WFWorkflowIconGlyphNumber: 59842, WFWorkflowIconStartColor: 4251333119 },
  WFWorkflowTypes: ["ActionExtension"],
  WFWorkflowInputContentItemClasses: ["WFURLContentItem", "WFStringContentItem", "WFSafariWebPageContentItem"],
  WFWorkflowOutputContentItemClasses: [],
  WFWorkflowHasShortcutInputVariables: true,
  WFWorkflowHasOutputFallback: false,
  WFWorkflowNoInputBehavior: { Name: "WFWorkflowNoInputBehaviorGetClipboard", Parameters: {} },
  WFWorkflowImportQuestions: [],
  WFWorkflowActions: [
    action("comment", { WFCommentActionText: "Dán khoá lấy trong app đè lên dòng chữ ở ô ngay bên dưới." }),
    action("gettext", { UUID: keyId, CustomOutputName: "Khoá", WFTextActionText: "DÁN KHOÁ VÀO ĐÂY" }),
    action("downloadurl", {
      UUID: answerId,
      Advanced: true,
      WFURL: new URL("/api/share", address).href,
      WFHTTPMethod: "POST",
      WFHTTPBodyType: "JSON",
      WFJSONValues: {
        Value: {
          WFDictionaryFieldValueItems: [
            field("key", outputOf(keyId, "Khoá")),
            field("text", variable({ Type: "ExtensionInput" })),
          ],
        },
        WFSerializationType: "WFDictionaryFieldValue",
      },
    }),
    action("notification", {
      WFNotificationActionTitle: "Ăn gì cũng được",
      WFNotificationActionBody: outputOf(answerId, "Contents of URL"),
    }),
  ],
};

const escape = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function plist(value) {
  if (typeof value === "string") return `<string>${escape(value)}</string>`;
  if (typeof value === "number") return `<integer>${value}</integer>`;
  if (typeof value === "boolean") return `<${value}/>`;
  if (Array.isArray(value)) return `<array>${value.map(plist).join("")}</array>`;
  const entries = Object.entries(value).map(([key, v]) => `<key>${escape(key)}</key>${plist(v)}`);
  return `<dict>${entries.join("")}</dict>`;
}

writeFileSync(
  out,
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n' +
    `<plist version="1.0">${plist(workflow)}</plist>\n`,
);
