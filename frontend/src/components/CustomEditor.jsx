import { useEffect, useRef, useState } from "react";
import ClassicEditor from "@ckeditor/ckeditor5-build-classic";
import http from "../utils/http";
import { isSafeUrl } from "../utils/helpers";

// CKEditor Classic build accepts only raster image MIME types here to block SVG script execution.
const READ_ONLY_LOCK_ID = "custom-editor-readonly";
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

// Custom upload adapter for CKEditor image uploads
class UploadAdapter {
  constructor(loader) {
    this.loader = loader;
    this.abortController = new AbortController();
  }

  upload() {
    return this.loader.file.then(
      (file) =>
        new Promise((resolve, reject) => {
          if (!file || !ALLOWED_IMAGE_TYPES.has(String(file.type || "").toLowerCase())) {
            reject(new Error("Only PNG, JPG, GIF, or WEBP images are allowed."));
            return;
          }

          if (file.size > MAX_UPLOAD_BYTES) {
            reject(new Error("Image size must not exceed 5 MB."));
            return;
          }

          const formData = new FormData();
          formData.append("image", file);

          http
            .post("editor/upload", formData, {
              headers: { "Content-Type": "multipart/form-data" },
              signal: this.abortController.signal,
            })
            .then((res) => {
              const imageUrl = res?.data?.data?.url || res?.data?.url;

              if (!imageUrl || !isSafeUrl(imageUrl)) {
                reject(new Error(res?.data?.message || "Invalid image upload URL"));
                return;
              }

              resolve({
                default: imageUrl,
              });
            })
            .catch((err) => {
              reject(err);
            });
        })
    );
  }

  abort() {
    this.abortController.abort();
  }
}

function CustomUploadPlugin(editor) {
  editor.plugins.get("FileRepository").createUploadAdapter = (loader) => {
    return new UploadAdapter(loader);
  };
}

/**
 * Managed CKEditor 5 wrapper that serializes async mount/destroy lifecycles under React StrictMode.
 */
const CustomEditor = ({
  value = "",
  onChange,
  readOnly = false,
  editorMinHeight = "260px",
}) => {
  const containerRef = useRef(null);
  const editorRef = useRef(null);
  const lifecycleQueueRef = useRef(Promise.resolve());
  const onChangeRef = useRef(onChange);
  const initialValueRef = useRef(value || "");
  const readOnlyRef = useRef(Boolean(readOnly));
  const [initError, setInitError] = useState(null);

  // Keep the latest callback ref so the editor listener does not force re-creating CKEditor on re-renders.
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    initialValueRef.current = value || "";
    const editor = editorRef.current;
    if (!editor || editor.state === "destroyed") return;

    const nextValue = value || "";
    if (editor.getData() !== nextValue) {
      editor.setData(nextValue);
    }
  }, [value]);

  useEffect(() => {
    readOnlyRef.current = Boolean(readOnly);
    const editor = editorRef.current;
    if (!editor || editor.state === "destroyed") return;

    if (readOnly) {
      editor.enableReadOnlyMode(READ_ONLY_LOCK_ID);
    } else {
      editor.disableReadOnlyMode(READ_ONLY_LOCK_ID);
    }
  }, [readOnly]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let cancelled = false;
    let instance = null;
    const EditorConstructor = ClassicEditor?.default || ClassicEditor;

    // Chain editor create/destroy promises sequentially so StrictMode double-mounts never leave orphaned editors.
    lifecycleQueueRef.current = lifecycleQueueRef.current
      .catch(() => {})
      .then(async () => {
        if (cancelled) return;

        container.innerHTML = "";
        const host = document.createElement("div");
        container.appendChild(host);

        const created = await EditorConstructor.create(host, {
          licenseKey: "GPL",
          initialData: initialValueRef.current,
          extraPlugins: [CustomUploadPlugin],
        });

        if (cancelled) {
          await created.destroy().catch(() => {});
          container.innerHTML = "";
          return;
        }

        instance = created;
        editorRef.current = created;

        if (readOnlyRef.current) {
          created.enableReadOnlyMode(READ_ONLY_LOCK_ID);
        }

        created.model.document.on("change:data", () => {
          onChangeRef.current?.(created.getData());
        });
      })
      .catch(() => {
        if (!cancelled) {
          setInitError("Rich text editor failed to load.");
        }
      });

    return () => {
      cancelled = true;
      const toDestroy = instance;
      editorRef.current = null;
      lifecycleQueueRef.current = lifecycleQueueRef.current
        .catch(() => {})
        .then(async () => {
          if (toDestroy && toDestroy.state !== "destroyed") {
            await toDestroy.destroy().catch(() => {});
          }
          container.innerHTML = "";
        });
    };
  }, []);

  if (initError) {
    return (
      <div>
        <textarea
          className="form-control"
          style={{ minHeight: editorMinHeight }}
          value={value || ""}
          readOnly={readOnly}
          onChange={(e) => onChange?.(e.target.value)}
        />
        <small className="text-muted d-block mt-1">
          Rich text toolbar unavailable ({initError}). Using plain HTML/text fallback.
        </small>
      </div>
    );
  }

  return (
    <div style={{ "--editor-min-height": editorMinHeight }}>
      <div ref={containerRef} />
    </div>
  );
};

export default CustomEditor;
