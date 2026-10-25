import { useEffect, useRef, useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { Camera, Check, ImageUp, Plus, Trash2, Wallet, X } from "lucide-react";
import { usePortal } from "../app/portal";
import { Button, Card, CardHead, Field, Input } from "../components/ui";
import { CamelliaGlyph } from "../components/BrandMark";
import { useToast } from "../components/ToastProvider";
import { canManage } from "../domain/access";
import { formatRupiah } from "../domain/format";
import { normalizeBlocks } from "../domain/households";

export function SetelanPage() {
  const { user, settings, actions } = usePortal();
  const { push } = useToast();
  const isAdmin = canManage(user?.role);

  const [kasNominal, setKasNominal] = useState(String(settings.kasNominal));
  const [minyakPrice, setMinyakPrice] = useState(String(settings.minyakPerLiter));
  const [botolPrice, setBotolPrice] = useState(String(settings.botolPerKg));
  const [blocks, setBlocks] = useState<string[]>(settings.blocks);
  const [newBlock, setNewBlock] = useState("");
  const [iconPreview, setIconPreview] = useState<string | undefined>(settings.iconDataUrl);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const iconInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setKasNominal(String(settings.kasNominal));
    setMinyakPrice(String(settings.minyakPerLiter));
    setBotolPrice(String(settings.botolPerKg));
    setBlocks(settings.blocks);
    setIconPreview(settings.iconDataUrl);
  }, [settings]);

  if (!isAdmin) return <Navigate to="/" replace />;

  async function handleIconFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Pilih berkas gambar PNG atau JPG.");
      return;
    }
    if (file.size > 1_500_000) {
      setError("Ukuran gambar maksimal 1,5 MB.");
      return;
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Gagal membaca gambar."));
      reader.readAsDataURL(file);
    }).catch(() => null);
    if (!dataUrl) {
      setError("Gagal membaca gambar.");
      return;
    }
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 256;
      const context = canvas.getContext("2d");
      if (!context) return;
      const size = Math.min(image.width, image.height);
      context.drawImage(
        image,
        (image.width - size) / 2,
        (image.height - size) / 2,
        size,
        size,
        0,
        0,
        256,
        256,
      );
      setIconPreview(canvas.toDataURL("image/png"));
      setError(null);
    };
    image.onerror = () => setError("Gambar tidak dapat dibuka.");
    image.src = dataUrl;
  }

  function addBlock() {
    const value = newBlock.trim().toUpperCase();
    if (!/^[A-Z]{1,2}$/.test(value)) {
      setError("Nama blok berupa 1–2 huruf, misalnya L.");
      return;
    }
    if (blocks.includes(value)) {
      setError(`Blok ${value} sudah ada.`);
      return;
    }
    if (blocks.length >= 26) {
      setError("Maksimal 26 blok.");
      return;
    }
    setBlocks(normalizeBlocks([...blocks, value]));
    setNewBlock("");
    setError(null);
  }

  function removeBlock(block: string) {
    if (blocks.length <= 1) {
      setError("Minimal satu blok harus aktif.");
      return;
    }
    setBlocks(blocks.filter((item) => item !== block));
    setError(null);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await actions.saveSettings({
        kasNominal: Number(kasNominal),
        minyakPerLiter: Number(minyakPrice),
        botolPerKg: Number(botolPrice),
        blocks,
        iconDataUrl: iconPreview,
      });
      push("success", "Setelan aplikasi disimpan.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menyimpan pengaturan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2 className="page-title">Setelan cluster</h2>
          <p className="page-desc">
            Nominal iuran dan harga limbah menjadi acuan seluruh warga. Perubahan berlaku untuk
            pembayaran dan setoran berikutnya.
          </p>
        </div>
      </div>

      <form className="settings-layout" onSubmit={save}>
        <Card>
          <CardHead
            title="Iuran & harga limbah"
            subtitle="Dipakai saat warga membayar iuran dan saat setoran diverifikasi."
          />
          <div className="card-body settings-grid">
            <Field
              label="Iuran per rumah / bulan"
              htmlFor="setting-kas"
              hint={formatRupiah(Number(kasNominal) || 0)}
            >
              <Input
                id="setting-kas"
                type="number"
                min="1000"
                step="1000"
                inputMode="numeric"
                required
                value={kasNominal}
                onChange={(event) => setKasNominal(event.target.value)}
              />
            </Field>
            <Field
              label="Harga minyak jelantah / liter"
              htmlFor="setting-minyak"
              hint={formatRupiah(Number(minyakPrice) || 0)}
            >
              <Input
                id="setting-minyak"
                type="number"
                min="500"
                step="500"
                inputMode="numeric"
                required
                value={minyakPrice}
                onChange={(event) => setMinyakPrice(event.target.value)}
              />
            </Field>
            <Field
              label="Harga botol plastik / kg"
              htmlFor="setting-botol"
              hint={formatRupiah(Number(botolPrice) || 0)}
            >
              <Input
                id="setting-botol"
                type="number"
                min="500"
                step="500"
                inputMode="numeric"
                required
                value={botolPrice}
                onChange={(event) => setBotolPrice(event.target.value)}
              />
            </Field>
            <p className="card-note settings-note">
              <Wallet size={14} /> Contoh: setoran 1 liter minyak dihargai{" "}
              {formatRupiah(Number(minyakPrice) || 0)}.
            </p>
          </div>
        </Card>

        <Card>
          <CardHead
            title="Blok rumah"
            subtitle="Blok aktif tampil di direktori warga dan pilihan saat menambah rumah."
          />
          <div className="card-body block-editor">
            <div className="chip-row" role="group" aria-label="Blok rumah aktif">
              {blocks.map((block) => (
                <span key={block} className="chip is-active block-chip">
                  Blok {block}
                  <button
                    type="button"
                    aria-label={`Hapus blok ${block}`}
                    onClick={() => removeBlock(block)}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
            <div className="block-add">
              <Input
                aria-label="Blok baru"
                placeholder="Blok baru, mis. L"
                maxLength={2}
                value={newBlock}
                onChange={(event) => setNewBlock(event.target.value)}
              />
              <Button type="button" variant="secondary" onClick={addBlock}>
                <Plus size={14} /> Tambah blok
              </Button>
            </div>
            <p className="card-note">
              Blok default A–K. Blok yang dihapus tidak menghapus rumah, tetapi rumah tersebut
              tetap muncul di direktori pada bloknya.
            </p>
          </div>
        </Card>

        <Card>
          <CardHead
            title="Ikon aplikasi"
            subtitle="Gambar dipotong persegi dan dipakai pada header, tab browser, serta layar utama."
          />
          <div className="card-body">
            <div className="icon-setting">
              <div className="icon-preview">
                {iconPreview ? (
                  <img src={iconPreview} alt="Ikon aplikasi saat ini" />
                ) : (
                  <CamelliaGlyph size={40} />
                )}
              </div>
              <div className="icon-setting-copy">
                <strong>{iconPreview ? "Ikon kustom aktif" : "Ikon bunga camellia"}</strong>
                <p>Gunakan logo persegi minimal 256 × 256 piksel, maksimal 1,5 MB.</p>
                <div className="icon-actions">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => iconInputRef.current?.click()}
                  >
                    <Camera size={14} /> Pilih gambar
                  </Button>
                  {iconPreview ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setIconPreview(undefined)}
                    >
                      <Trash2 size={14} /> Hapus ikon
                    </Button>
                  ) : null}
                </div>
                <input
                  ref={iconInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="file-input"
                  aria-label="Pilih ikon aplikasi"
                  onChange={(event) => handleIconFile(event.target.files?.[0])}
                />
              </div>
            </div>
          </div>
        </Card>

        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="settings-save">
          <p>
            <ImageUp size={14} /> Setelan tersimpan untuk seluruh warga.
          </p>
          <Button type="submit" loading={saving}>
            <Check size={16} /> Simpan pengaturan
          </Button>
        </div>
      </form>
    </div>
  );
}
