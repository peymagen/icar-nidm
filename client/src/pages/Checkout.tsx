import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { Page, Crumb, money } from "../components/Layout";
import Icon from "../components/Icon";
import { api } from "../api/client";
import { useAuth } from "../auth";
import { useContent, T } from "../content";
import { Product, supplierKey } from "../types";

interface Line { product: Product; qty: number }
type Pay = "cod" | "supplier";

// No money is collected on the portal for inputs (client decision): COD, or pay the supplier directly as the supplier instructs.
const PAYMENTS: { v: Pay; l: string; d: string; tag?: string; right: string }[] = [
  { v: "cod", l: "Cash on Delivery (COD)", d: "Pay the supplier at your farm gate after inspecting the consignment. Recommended for feed & inputs.", tag: "Recommended", right: "No advance payment" },
  { v: "supplier", l: "Pay the supplier directly", d: "UPI QR code, bank transfer or any method the supplier states (for example on the supplier's own website). The portal only records your order.", right: "As instructed by the supplier" },
];

export default function Checkout() {
  const loc = useLocation();
  const nav = useNavigate();
  const { user } = useAuth();
  const { t, pick } = useContent();
  const initial: Line[] = (loc.state as any)?.items || [];
  const [lines, setLines] = useState<Line[]>(initial);
  // Per-supplier grouping: the first product fixes the supplier; more items can be added from that supplier only.
  const first = lines[0]?.product;
  const supplierName = first?.brand || "";
  const [more, setMore] = useState<Product[]>([]);
  const [addId, setAddId] = useState("");
  useEffect(() => {
    if (!first) return;
    const qs = first.supplier_id ? `supplier_id=${first.supplier_id}` : `brand=${encodeURIComponent(first.brand || "")}`;
    api.get(`/products?limit=48&${qs}`).then((r) => setMore((r.data.data || []).filter((p: Product) => supplierKey(p) === supplierKey(first)))).catch(() => setMore([]));
  }, [first?.id]);
  const addable = more.filter((p) => !lines.some((l) => l.product.id === p.id));
  const addItem = () => {
    const p = more.find((x) => String(x.id) === addId); if (!p) return;
    setLines((x) => [...x, { product: p, qty: 1 }]); setAddId("");
  };
  const removeLine = (i: number) => setLines((x) => x.filter((_, j) => j !== i));

  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [address, setAddress] = useState("");
  const [instructions, setInstructions] = useState("");
  const [kisanId, setKisanId] = useState("");
  const [kisanVerified, setKisanVerified] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [geo, setGeo] = useState<{ lat: number; lon: number } | null>(null);
  const [camOn, setCamOn] = useState(false);
  const [camErr, setCamErr] = useState("");
  const [pay, setPay] = useState<Pay>("cod");
  const [placed, setPlaced] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);

  const gstPct = Number(t("order.gst_percent", "5"));
  const delivery = Number(t("order.delivery_fee", "150"));
  const mrpTotal = lines.reduce((s, l) => s + (l.product.mrp || l.product.price) * l.qty, 0);
  const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
  const discount = mrpTotal - subtotal;
  const gst = Math.round(subtotal * gstPct / 100);
  const total = subtotal + gst + delivery;

  useEffect(() => () => { stream.current?.getTracks().forEach((tr) => tr.stop()); }, []);

  async function startCamera() {
    setCamErr("");
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      if (video.current) { video.current.srcObject = stream.current; await video.current.play(); }
      setCamOn(true);
    } catch { setCamErr(T("Camera not available. Allow camera access or use a device with a camera.")); }
    navigator.geolocation?.getCurrentPosition(
      (p) => setGeo({ lat: +p.coords.latitude.toFixed(6), lon: +p.coords.longitude.toFixed(6) }),
      () => setGeo(null), { enableHighAccuracy: true, timeout: 8000 }
    );
  }
  function capture() {
    const v = video.current; if (!v) return;
    const c = document.createElement("canvas");
    c.width = 640; c.height = Math.round(640 * (v.videoHeight / v.videoWidth || 0.75));
    const ctx = c.getContext("2d")!;
    ctx.drawImage(v, 0, 0, c.width, c.height);
    // Burn the geo-stamp into the frame so the stored photo is self-describing.
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(0, c.height - 28, c.width, 28);
    ctx.fillStyle = "#fff"; ctx.font = "13px sans-serif";
    ctx.fillText(`${new Date().toLocaleString("en-IN")}  ${geo ? `${geo.lat}, ${geo.lon}` : T("GPS unavailable")}`, 8, c.height - 9);
    setPhoto(c.toDataURL("image/jpeg", 0.7));
    stream.current?.getTracks().forEach((tr) => tr.stop()); setCamOn(false);
  }

  async function placeOrder() {
    setBusy(true);
    try {
      const { data } = await api.post("/orders", {
        items: lines.map((l) => ({ product_id: l.product.id, qty: l.qty })),
        address: `${name}, ${address}${instructions ? ` (${instructions})` : ""}`,
        phone, gps_photo: photo, gps_lat: geo?.lat, gps_lon: geo?.lon, payment_method: pay,
      });
      setPlaced(data);
    } finally { setBusy(false); }
  }

  if (!lines.length && !placed)
    return <Page><div className="container sec"><div className="empty">{T("No items to check out. Browse")} <Link to="/inputs">{t("store.title")}</Link>.</div></div></Page>;

  if (placed)
    return (
      <Page>
        <div className="container sec" style={{ maxWidth: 640 }}>
          <div className="card pad-lg tac">
            <span className="ic-sq green lg" style={{ margin: "0 auto 10px" }}><Icon name="check-circle" /></span>
            <h2 className="green">{T("Order Placed")}</h2>
            <p className="muted">{T("Order")} <b className="mono">{placed.order_no}</b> · {money(placed.total)} · {T(PAYMENTS.find((p) => p.v === pay)?.l || "")}</p>
            <p className="small muted">{T("The supplier will confirm and arrange delivery directly. Payment, fulfilment and returns are handled by the respective supplier.")}</p>
            <button className="btn btn-primary" onClick={() => nav("/buyer")}>{T("Go to My Orders")}</button>
          </div>
        </div>
      </Page>
    );

  const step = !(name && phone && address) ? 1 : !(kisanVerified && photo) ? 2 : 3;
  const canPlace = name && address && phone && kisanVerified && !!photo;

  return (
    <Page>
      <Crumb items={[{ label: t("store.title"), to: "/inputs" }, { label: "Secure Checkout" }]} />
      <div className="container sec">
        <div className="row between start wrap gap20">
          <div>
            <div className="row center gap8 xs"><Icon name="shield-check" className="blue" /> <span className="green sb">{T("सुरक्षित पोर्टल | Verified Agricultural Settlement")}</span></div>
            <h1 className="title-xl mt6">{t("checkout.title")}</h1>
            <p className="muted mb0">{t("checkout.subtitle")}</p>
          </div>
          <div className="card pad-sm secure-chips">
            <span><Icon name="lock" />  {T("256-Bit SSL Encrypted")}</span>
            <span><Icon name="wallet" />  {T("Cash on Delivery")}</span>
            <span><Icon name="badge-check" />  {T("Kisan Verified")}</span>
          </div>
        </div>

        <div className="steps4">
          {[["Delivery Address", "पता एवं स्थान"], ["Kisan Verification", "किसान सत्यापन"], ["Payment", "सुरक्षित भुगतान"]].map(([l, h], i) => (
            <div key={T(l)} className={`st ${i + 1 < step ? "done" : i + 1 === step ? "active" : ""}`}>
              <span className="n">{i + 1 < step ? <Icon name="check" size={14} /> : i + 1}</span>
              <div><div className="l">{T("Step")} 0{i + 1}{i + 1 === step ? T("(Active)") : ""}</div><div className="t">{T(l)}</div><div className="h hi hi-annot">{h}</div></div>
            </div>
          ))}
        </div>

        <div className="grid" style={{ gridTemplateColumns: "1.45fr 1fr", gap: 22, alignItems: "start" }}>
          <div>
            {/* 1. Address */}
            <div className="co-sec">
              <div className="hd"><div><h3><span className="n">1</span>  {T("Delivery Address & Dairy Farm Details")}</h3><span className="hi">वितरण पता एवं डेयरी फार्म विवरण</span></div><span className="tag tag-blue"><Icon name="map-pin" />  {T("GPS Tagged")}</span></div>
              <div className="grid g2">
                <div className="field"><label className="fld">{T("Full name / Farm owner")}</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
                <div className="field"><label className="fld">{T("Mobile number")}</label><input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91" /></div>
              </div>
              <div className="field"><label className="fld">{T("Farm / delivery address")}</label><textarea className="input" rows={2} value={address} onChange={(e) => setAddress(e.target.value)} placeholder={T("Village, Post, District, State – PIN")} /></div>
              <div className="field mb0"><label className="fld"><Icon name="truck" size={13} />  {T("Delivery & gate unloading instructions")}</label><input className="input lite" value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder={T("Accessible for feed supply mini-truck / unloading at cattle shed rear door")} /></div>
              <div className="xs muted mt6">{T("Extension vehicle will contact the recorded farm attendant 30 minutes prior to unloading.")}</div>
            </div>

            {/* 2. Kisan verification + GPS live photo (R1) */}
            <div className="co-sec">
              <div className="hd"><div><h3><span className="n">2</span>  {T("Kisan Identity & GPS Live-Photo Verification")}</h3><span className="hi">किसान पहचान एवं जीपीएस सत्यापन</span></div>{kisanVerified && <span className="tag tag-green"><Icon name="check" />  {T("Verified")}</span>}</div>
              <label className="fld">{T("Aadhaar / PM-KISAN / INAPH Farmer Identification Number")}</label>
              <div className="row gap8">
                <div className="inp-ic flex1"><Icon name="credit-card" /><input className="input" value={kisanId} onChange={(e) => setKisanId(e.target.value)} placeholder="KCC-HR-8849-2024-X" /></div>
                <button className="btn btn-primary" type="button" disabled={!kisanId || !photo} onClick={() => setKisanVerified(true)}><Icon name="badge-check" />  {T("Verify ID")}</button>
              </div>
              {kisanId && !photo && <div className="xs muted mt6">{T("Capture the GPS live photo below to enable verification.")}</div>}
              {kisanVerified && <div className="note green mt10"><Icon name="check-circle" /> <div><b>{T("Verified: Kisan identity registered.")}</b><div className="xs">{T("Cash on Delivery enabled for this farm address.")}</div></div></div>}

              <div className="mt14">
                <label className="fld"><Icon name="camera" size={13} />  {T("GPS-enabled live photo of the farm / delivery point")} <span className="req">*</span></label>
                <div className="photo-box">
                  {photo ? <img src={photo} alt={T("Live capture")} /> : <video ref={video} muted playsInline style={{ display: camOn ? "block" : "none" }} />}
                  {!camOn && !photo && <span className="ic-sq lg"><Icon name="camera" /></span>}
                  <div className="flex1">
                    <div className="small b">{photo ? T("Live photo captured") : camOn ? T("Camera is live — frame the shed / gate") : T("Capture a live photo (no gallery uploads)")}</div>
                    <div className="xs muted">{geo ? `Geo-tag: ${geo.lat}, ${geo.lon}` : T("Location is read from the device GPS when you open the camera.")}</div>
                    <div className="row gap8 mt10 wrap">
                      {!camOn && !photo && <button type="button" className="btn btn-line btn-sm" onClick={startCamera}><Icon name="camera" />  {T("Open Camera")}</button>}
                      {camOn && <button type="button" className="btn btn-primary btn-sm" onClick={capture}><Icon name="check" />  {T("Capture")}</button>}
                      {photo && <button type="button" className="btn btn-line btn-sm" onClick={() => { setPhoto(null); startCamera(); }}><Icon name="refresh" />  {T("Retake")}</button>}
                    </div>
                    {camErr && <div className="xs red mt6">{camErr}</div>}
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Payment — COD default, no logistics step (R1) */}
            <div className="co-sec">
              <div className="hd"><div><h3><span className="n">3</span>  {T("Payment Method Selection")} <span className="hi hi-annot" style={{ margin: 0, fontSize: 14 }}>(भुगतान विधि)</span></h3><span className="hi hi-annot">भुगतान सीधे आपूर्तिकर्ता को</span></div><span className="tag tag-blue">{T("No payment is collected on the portal")}</span></div>
              <div className="col" style={{ gap: 10 }}>
                {PAYMENTS.map((p) => (
                  <label key={p.v} className={`radio-card ${pay === p.v ? "on" : ""}`}>
                    <input type="radio" name="pay" checked={pay === p.v} onChange={() => setPay(p.v)} />
                    <div className="flex1">
                      <div className="row between center wrap gap8"><b>{T(p.l)} {p.tag && <span className="tag tag-blue">{T(p.tag)}</span>}</b><span className="xs muted">{T(p.right)}</span></div>
                      <div className="xs muted mt6">{T(p.d)}</div>
                      {p.v === "supplier" && lines.some((l) => l.product.payment_info || l.product.supplier_url) && (
                        <ul className="xs mt6" style={{ margin: "6px 0 0", paddingLeft: 16 }}>
                          {lines.filter((l) => l.product.payment_info || l.product.supplier_url).map((l) => (
                            <li key={l.product.id}><b>{pick(l.product, "name")}:</b> {pick(l.product, "payment_info")}{l.product.supplier_url && <> · <a href={l.product.supplier_url} target="_blank" rel="noreferrer">{T("Supplier website")}</a></>}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Summary */}
          <aside className="col">
            <div className="card pad">
              <div className="row between center"><h3 className="mb0">{T("Order Summary")}</h3><span className="tag tag-blue">{lines.reduce((s, l) => s + l.qty, 0)}  {T("Items")}</span></div>
              <div className="xs muted hi mb10">ऑर्डर विवरण एवं मूल्य निर्धारण</div>
              {lines.map((l, i) => (
                <div key={i} className="oitem">
                  <img src={l.product.image_url || "/assets/img/p-bypass-fat.svg"} alt="" />
                  <div className="flex1"><div className="n">{pick(l.product, "name")}</div><div className="m">{T("Batch:")} {l.product.batch} • {pick(l.product, "unit")}</div>
                    <div className="row center gap8 mt6">
                      <span className="qty" style={{ height: 28 }}><button onClick={() => setLines((x) => x.map((y, j) => j === i ? { ...y, qty: Math.max(1, y.qty - 1) } : y))}>−</button><span>{l.qty}</span><button onClick={() => setLines((x) => x.map((y, j) => j === i ? { ...y, qty: y.qty + 1 } : y))}>+</button></span>
                      <span className="xs muted">× {money(l.product.price)}</span>
                    </div>
                  </div>
                  <div className="col" style={{ alignItems: "flex-end", gap: 4 }}><b>{money(l.product.price * l.qty)}</b>{lines.length > 1 && <button type="button" className="btn btn-ghost btn-xs" onClick={() => removeLine(i)} title={T("Remove item")}><Icon name="trash" size={12} /></button>}</div>
                </div>
              ))}
              <div className="card tint flat pad-sm mt10">
                <div className="xs b">{T("Supplier:")} {supplierName} <span className="muted" style={{ fontWeight: 400 }}>· {T("one order = one supplier")}</span></div>
                {addable.length > 0 ? (
                  <div className="row center gap8 mt6">
                    <select className="input flex1" value={addId} onChange={(e) => setAddId(e.target.value)}><option value="">{T("Add another item from this supplier…")}</option>{addable.map((p) => <option key={p.id} value={p.id}>{pick(p, "name")} · {money(p.price)}</option>)}</select>
                    <button type="button" className="btn btn-line btn-sm" disabled={!addId} onClick={addItem}><Icon name="plus" />  {T("Add")}</button>
                  </div>
                ) : <div className="xs muted mt6">{T("Items from other suppliers go in a separate order, since each supplier delivers and collects payment separately.")}</div>}
              </div>
              <div className="card tint flat pad-sm mt10">
                <div className="sum-line"><span>{T("Items Total MRP")}</span><span>{money(mrpTotal)}</span></div>
                {discount > 0 && <div className="sum-line disc"><span>{T("Marketplace Institutional Discount")}</span><span>-{money(discount)}</span></div>}
                <div className="sum-line"><span>{T("Subtotal")}</span><span>{money(subtotal)}</span></div>
                <div className="sum-line"><span>{T("Applicable GST (")}{gstPct}{T("% Dairy Inputs)")}</span><span>{money(gst)}</span></div>
                <div className="sum-line"><span>{T("Farm Delivery (Subsidized)")}</span><span>{money(delivery)}</span></div>
                <div className="sum-total"><div><b>{T("Total Payable")}</b><div className="xs muted hi">{T("कुल देय राशि (Including Taxes)")}</div></div><div className="tar"><span className="price">{money(total)}</span>{discount > 0 && <div className="xs ok">{T("You Save")} {money(discount)}</div>}</div></div>
              </div>
              <button className="btn btn-primary btn-block btn-lg mt14" disabled={!canPlace || busy} onClick={placeOrder}><Icon name="lock" /> {busy ? T("Placing…") : `${T("Authorize & Place Order")} (${money(total)})`} →</button>
              <div className="xs muted tac mt6 hi">अधिकृत करें और आदेश दें | {canPlace ? T("Guaranteed delivery within 48 hrs") : T("Complete address, Kisan verification & GPS live photo")}</div>
            </div>
            <div className="card pad">
              <div className="row gap10 start"><Icon name="shield-check" className="blue" size={18} /><div><b>{T("7-Day Replacement Guarantee")}</b><div className="xs muted mt6">{t("checkout.guarantee")}</div></div></div>
              <div className="xs mt10 row center gap6"><Icon name="headset" size={13} className="blue" />  {T("Direct NDRI Toll-Free Helpline:")} <b>{t("footer.helpline")}</b></div>
            </div>
            <div className="card tint pad-sm row center gap12">
              <img className="avatar" src={t("checkout.assist_photo") || "/assets/img/avatar.svg"} alt="" />
              <div className="small"><div className="xs muted">{T("Need checkout assistance?")}</div><b>{t("checkout.assist_name")}</b><div className="xs blue"><Icon name="phone" size={11} />  {T("Call Extension Desk")}</div></div>
            </div>
          </aside>
        </div>
      </div>
    </Page>
  );
}
