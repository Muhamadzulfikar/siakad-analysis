import { createDosen } from "../api.js";
import { el } from "../utils/dom.js";
import { icon } from "../utils/icons.js";
import { notify } from "../utils/toast.js";
import { BTN, INPUT, LABEL } from "../styles.js";
import { openModal } from "./modal.js";

function createField({ name, label, placeholder, helper, autofocus = false }) {
  const inputId = `dosen-${name}`;
  const helpId = `${inputId}-help`;
  const errorId = `${inputId}-error`;

  const error = el("p", {
    id: errorId,
    class: "mt-1.5 hidden text-xs font-semibold text-rust"
  });

  const input = el("input", {
    id: inputId,
    name,
    type: "text",
    placeholder,
    required: true,
    autocomplete: "off",
    spellcheck: "false",
    class: `${INPUT} aria-[invalid=true]:border-rust aria-[invalid=true]:focus:border-rust aria-[invalid=true]:focus:ring-rust/15`,
    "aria-describedby": `${helpId} ${errorId}`,
    dataset: autofocus ? { autofocus: "" } : {}
  });

  input.addEventListener("input", () => {
    input.removeAttribute("aria-invalid");
    error.classList.add("hidden");
  });

  const wrapper = el("div", {}, [
    el("label", { for: inputId, class: LABEL }, [
      label,
      el("span", { class: "ml-0.5 text-rust", text: "*", "aria-hidden": "true" })
    ]),
    input,
    el("p", {
      id: helpId,
      class: "mt-1.5 text-xs leading-relaxed text-muted",
      text: helper
    }),
    error
  ]);

  const setError = (message) => {
    error.textContent = message;
    error.classList.remove("hidden");
    input.setAttribute("aria-invalid", "true");
  };

  return { wrapper, input, setError, name, label };
}

export function openDosenForm({ onCreated } = {}) {
  const formId = "dosen-create-form";

  const nameField = createField({
    name: "name",
    label: "Nama lengkap",
    placeholder: "Contoh: Dr. Siti Rahmawati, M.Kom.",
    helper: "Gunakan nama sesuai data SIAKAD agar hasil sinkronisasi lebih akurat.",
    autofocus: true
  });

  const idField = createField({
    name: "dikti_id",
    label: "ID PDDIKTI",
    placeholder: "Contoh: ywY2x_0-jYHruY0AmDjQSIH...",
    helper: "ID unik dosen dari PDDIKTI. Salin persis tanpa spasi tambahan."
  });

  const form = el("form", {
    id: formId,
    class: "space-y-5",
    novalidate: true
  });

  form.append(
    el(
      "div",
      {
        class:
          "flex items-start gap-2.5 rounded-lg border border-line bg-paper/60 p-3 text-xs leading-relaxed text-muted"
      },
      [
        icon("info", "mt-0.5 h-4 w-4 shrink-0 text-muted"),
        el("p", {
          text:
            "NIDN, NUPTK, program studi, dan perguruan tinggi akan dilengkapi otomatis saat sinkronisasi dijalankan."
        })
      ]
    ),
    nameField.wrapper,
    idField.wrapper
  );

  const cancelButton = el(
    "button",
    { type: "button", class: BTN.secondary },
    "Batal"
  );

  const submitButton = el(
    "button",
    { type: "submit", form: formId, class: BTN.primary },
    [icon("plus", "h-4 w-4"), el("span", { text: "Simpan dosen" })]
  );

  const modal = openModal({
    title: "Tambah dosen",
    description:
      "Simpan dosen secara manual sebelum proses sinkronisasi berikutnya.",
    body: form,
    actions: [cancelButton, submitButton],
    width: "max-w-xl"
  });

  const setSubmitting = (value) => {
    submitButton.disabled = value;
    submitButton.replaceChildren(
      icon(value ? "refresh" : "plus", `h-4 w-4 ${value ? "animate-spin" : ""}`),
      el("span", { text: value ? "Menyimpan…" : "Simpan dosen" })
    );
  };

  cancelButton.addEventListener("click", () => modal.close());

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = nameField.input.value.trim();
    const diktiId = idField.input.value.trim();
    let invalid = null;

    nameField.input.removeAttribute("aria-invalid");
    idField.input.removeAttribute("aria-invalid");

    if (!name) {
      nameField.setError("Nama dosen wajib diisi.");
      invalid = invalid ?? nameField.input;
    }

    if (!diktiId) {
      idField.setError("ID PDDIKTI wajib diisi.");
      invalid = invalid ?? idField.input;
    }

    if (invalid) {
      invalid.focus();
      return;
    }

    setSubmitting(true);

    try {
      await createDosen({ dikti_id: diktiId, name });
      notify.success("Dosen ditambahkan", `${name} berhasil disimpan.`);
      modal.close();
      onCreated?.();
    } catch (error) {
      notify.error("Gagal menambahkan dosen", error.message);

      if (submitButton.isConnected) {
        setSubmitting(false);
      }
    }
  });
}
