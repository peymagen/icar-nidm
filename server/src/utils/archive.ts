import { RowDataPacket } from "mysql2";
import { query, exec } from "../db";
import { config } from "../config";

/**
 * 10-year archival (SOW): nothing an admin or seller "deletes" is removed from the database. Rows are stamped
 * `archived_at` / `archived_by`, disappear from every public and operational query, and can be restored from the
 * admin console's Archive tab. Transactional records (orders, certificates, enquiries, point ledger, feedback) are
 * never deleted at all. Archived rows older than ARCHIVE_RETENTION_YEARS are purged by the maintenance job.
 */
export const ARCHIVABLE = {
  users:            { label: "COALESCE(t.farm_name, t.name)", sub: "COALESCE(t.email, t.phone)", ui: "Users" },
  vendors:          { label: "t.company_name",                sub: "t.category", ui: "Vendors" },
  animals:          { label: "t.title",                       sub: "CONCAT(t.breed, ' · ', IFNULL(t.ear_tag, ''))", ui: "Animals" },
  products:         { label: "t.name",                        sub: "t.brand", ui: "Products" },
  updates:          { label: "t.text",                        sub: "t.posted_on", ui: "Updates" },
  research_centres: { label: "t.title",                       sub: "t.link", ui: "Research Tiles" },
  kms_resources:    { label: "t.title",                       sub: "t.kind", ui: "KMS Resources" },
  faqs:             { label: "t.question",                    sub: "NULL", ui: "FAQs" },
} as const;
export type ArchiveTable = keyof typeof ARCHIVABLE;
export const isArchivable = (t: string): t is ArchiveTable => Object.prototype.hasOwnProperty.call(ARCHIVABLE, t);

const stamp = () => new Date(Date.now() - new Date().getMilliseconds());

/** Archive one row (and, for a user, everything they own) with a shared timestamp so a restore can undo the set. */
export async function archiveRow(table: ArchiveTable, id: number | string, byUserId: number, extra?: string) {
  const at = stamp();
  const r = await exec(`UPDATE ${table} SET archived_at=:at, archived_by=:by WHERE id=:id AND archived_at IS NULL`,
    { at, by: byUserId, id });
  if (r.affectedRows && table === "users") {
    await exec("UPDATE animals SET archived_at=:at, archived_by=:by WHERE seller_id=:id AND archived_at IS NULL", { at, by: byUserId, id });
    await exec("UPDATE products SET archived_at=:at, archived_by=:by WHERE supplier_id=:id AND archived_at IS NULL", { at, by: byUserId, id });
  }
  if (r.affectedRows && table === "animals" && extra === "seller") {
    // a seller removing a listing also pulls it out of the Express Deal so a restore does not resurrect a paid slot
    await exec("UPDATE animals SET in_deal=0 WHERE id=:id", { id });
  }
  return r.affectedRows > 0;
}

/** Restore one row; for a user, also the rows archived together with them in the same operation. */
export async function restoreRow(table: ArchiveTable, id: number | string) {
  const rows = await query<RowDataPacket[]>(`SELECT archived_at, archived_by FROM ${table} WHERE id=:id AND archived_at IS NOT NULL`, { id });
  if (!rows.length) return false;
  const { archived_at: at, archived_by: by } = rows[0];
  await exec(`UPDATE ${table} SET archived_at=NULL, archived_by=NULL WHERE id=:id`, { id });
  if (table === "users") {
    await exec("UPDATE animals SET archived_at=NULL, archived_by=NULL WHERE seller_id=:id AND archived_at=:at AND archived_by<=>:by", { id, at, by });
    await exec("UPDATE products SET archived_at=NULL, archived_by=NULL WHERE supplier_id=:id AND archived_at=:at AND archived_by<=>:by", { id, at, by });
  }
  return true;
}

export interface ArchivedRow { table: ArchiveTable; id: number; label: string; sub: string | null; archived_at: string; archived_by_name: string | null }

/** Everything currently archived, newest first, across all archivable tables. */
export async function listArchived(limitPerTable = 200): Promise<ArchivedRow[]> {
  const out: ArchivedRow[] = [];
  for (const [table, m] of Object.entries(ARCHIVABLE) as [ArchiveTable, (typeof ARCHIVABLE)[ArchiveTable]][]) {
    const rows = await query<RowDataPacket[]>(
      `SELECT t.id, ${m.label} AS label, ${m.sub} AS sub, t.archived_at, b.name AS archived_by_name
         FROM ${table} t LEFT JOIN users b ON b.id=t.archived_by
        WHERE t.archived_at IS NOT NULL ORDER BY t.archived_at DESC LIMIT ${limitPerTable}`);
    for (const r of rows) out.push({ table, id: r.id, label: String(r.label ?? ""), sub: r.sub == null ? null : String(r.sub), archived_at: r.archived_at, archived_by_name: r.archived_by_name });
  }
  return out.sort((a, b) => String(b.archived_at).localeCompare(String(a.archived_at)));
}

/** Full rows for export (JSON), used by the admin "Export archive" button. */
export async function exportArchived(): Promise<Record<string, RowDataPacket[]>> {
  const out: Record<string, RowDataPacket[]> = {};
  for (const table of Object.keys(ARCHIVABLE) as ArchiveTable[]) {
    const cols = table === "users"
      ? "id,role,name,email,phone,farm_name,reg_id,district,state,points,membership,created_at,archived_at,archived_by"
      // omit KYC document blobs (aadhaar_doc / pan_doc / cheque / qr) from the export
      : table === "vendors"
      ? "id,user_id,category,company_name,company_address,company_pincode,gstin,aadhaar_last4,pan_last4,bank_name,account_number,ifsc,upi,plan,subscription_status,subscription_expiry,status,created_at,archived_at,archived_by"
      : "*";
    out[table] = await query<RowDataPacket[]>(`SELECT ${cols} FROM ${table} WHERE archived_at IS NOT NULL ORDER BY archived_at`);
  }
  return out;
}

/** Hard-delete archived rows past the retention period. Users are kept (they anchor orders/certificates). */
export async function purgeExpiredArchive(years = config.maintenance.retentionYears): Promise<Record<string, number>> {
  const report: Record<string, number> = {};
  if (!(years > 0)) return report;
  for (const table of Object.keys(ARCHIVABLE) as ArchiveTable[]) {
    if (table === "users") continue;
    const r = await exec(`DELETE FROM ${table} WHERE archived_at IS NOT NULL AND archived_at < DATE_SUB(NOW(), INTERVAL :y YEAR)`, { y: years });
    if (r.affectedRows) report[table] = r.affectedRows;
  }
  return report;
}
