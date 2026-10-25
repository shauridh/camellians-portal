// @vitest-environment jsdom
import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Modal } from "./ui";

/**
 * `onClose` inline meniru pola di seluruh halaman: identitasnya berubah setiap
 * render. Dulu effect `Modal` ikut memasang ulang dan memfokuskan tombol tutup,
 * sehingga di ponsel keypad tertutup pada setiap ketikan.
 */
function Harness() {
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(true);

  return (
    <Modal open={open} onClose={() => setOpen(false)} title="Tambah rumah">
      <input
        aria-label="Nomor rumah"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
    </Modal>
  );
}

describe("Modal", () => {
  it("mempertahankan fokus input sambil mengetik", () => {
    render(<Harness />);
    const input = screen.getByLabelText("Nomor rumah") as HTMLInputElement;

    input.focus();
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: "7" } });
    expect(input.value).toBe("7");
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: "77" } });
    expect(input.value).toBe("77");
    expect(document.activeElement).toBe(input);
  });
});
