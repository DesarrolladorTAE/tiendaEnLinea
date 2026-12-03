import Swal from "sweetalert2";
import "./panelAlert.css";

const dialog = Swal.mixin({
  width: 444,
  color: "var(--tlr-ink, #08385f)",
  background: "var(--tlr-surface, #fff)",
  buttonsStyling: false,
  reverseButtons: true,
});

export default {
  getContainer: Swal.getContainer,
  fire({ destructive, ...settings }) {
    return dialog.fire({
      confirmButtonText: "Entendido",
      cancelButtonText: "Cancelar",
      focusCancel: Boolean(settings.showCancelButton),
      ...settings,
      customClass: {
        container: "tlr-alert-layer",
        popup: "tlr-alert-dialog",
        confirmButton: destructive ? "tlr-alert-destructive" : "",
      },
    });
  },
};
