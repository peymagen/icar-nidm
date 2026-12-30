import { Router } from "express";
import { RowDataPacket } from "mysql2";
import { query, exec } from "../db";
import { requireAuth } from "../middleware/auth";

const router = Router();

/** Homepage "Latest Updates" ticker. */
router.get("/updates", async (_req, res) => {
  const rows = await query<RowDataPacket[]>(
    "SELECT * FROM updates WHERE archived_at IS NULL ORDER BY posted_on DESC LIMIT 10"
  );
  res.json(rows);
});

/** Lightweight homepage stats for category tiles. */
router.get("/home-stats", async (_req, res) => {
  const animals = await query<RowDataPacket[]>("SELECT COUNT(*) c FROM animals WHERE status='active' AND archived_at IS NULL");
  const cats = await query<RowDataPacket[]>(
    "SELECT category, COUNT(*) count FROM products WHERE status='active' AND archived_at IS NULL GROUP BY category"
  );
  res.json({ animals: animals[0].c, productCategories: cats });
});

/* ---------------- Wishlist / saved animals ---------------- */
router.get("/saved", requireAuth, async (req, res) => {
  const rows = await query<RowDataPacket[]>(
    `SELECT a.*, u.farm_name FROM saved_animals s
       JOIN animals a ON a.id=s.animal_id
       JOIN users u ON u.id=a.seller_id
      WHERE s.user_id=:id ORDER BY s.created_at DESC`,
    { id: req.user!.id }
  );
  res.json(rows);
});

router.post("/saved/:animalId", requireAuth, async (req, res) => {
  await exec(
    "INSERT IGNORE INTO saved_animals (user_id,animal_id) VALUES (:u,:a)",
    { u: req.user!.id, a: req.params.animalId }
  );
  res.json({ ok: true });
});

router.delete("/saved/:animalId", requireAuth, async (req, res) => {
  await exec("DELETE FROM saved_animals WHERE user_id=:u AND animal_id=:a", {
    u: req.user!.id, a: req.params.animalId,
  });
  res.json({ ok: true });
});

/* ---------------- Points & referral ---------------- */
router.get("/points", requireAuth, async (req, res) => {
  const user = await query<RowDataPacket[]>(
    "SELECT points, membership, referral_code FROM users WHERE id=:id", { id: req.user!.id }
  );
  const ledger = await query<RowDataPacket[]>(
    "SELECT * FROM point_ledger WHERE user_id=:id ORDER BY created_at DESC LIMIT 20",
    { id: req.user!.id }
  );
  res.json({ ...user[0], ledger });
});

/* ---------------- Contact / feedback form ---------------- */
router.post("/feedback", async (req, res) => {
  const { kind, name, contact, rating, message } = req.body || {};
  if (!name || !contact || !message) return res.status(400).json({ error: "name, contact and message are required" });
  await exec(
    "INSERT INTO feedback (kind,name,contact,rating,message,user_id) VALUES (:kind,:name,:contact,:rating,:message,:uid)",
    { kind: kind === "feedback" ? "feedback" : "contact", name: String(name).slice(0, 120), contact: String(contact).slice(0, 160),
      rating: rating ? Number(rating) : null, message: String(message).slice(0, 4000), uid: (req as any).user?.id ?? null }
  );
  res.json({ ok: true });
});

export default router;
