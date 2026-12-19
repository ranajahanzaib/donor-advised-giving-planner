export type EvidenceKind = "pub78" | "revocation";
export interface EvidenceRecord {
  code: string | null;
  effective_date: string | null;
  posting_date: string | null;
  reinstatement_date: string | null;
  source: string;
  imported_at: string;
}
export interface Evidence {
  pub78: EvidenceRecord | null;
  revocation: EvidenceRecord | null;
}
export function evidenceStatus(e: Evidence): string {
  // Historical revocations remain visible even after reinstatement.
  if (e.revocation) return "Revocation record requires review";
  if (e.pub78) return "Current supporting IRS record found";
  return "Additional verification needed";
}
export function parseEvidenceLine(line: string, kind: EvidenceKind) {
  const fields = line
    .replace(/^\uFEFF/, "")
    .trim()
    .split("|")
    .map((s) => s.trim());
  if (!/^\d{9}$/.test(fields[0] || "")) return null;
  if (fields.length < (kind === "pub78" ? 6 : 12))
    throw Error("Unexpected IRS evidence field count");
  return kind === "pub78"
    ? {
        ein: fields[0],
        code: fields[5] || null,
        effective_date: null,
        posting_date: null,
        reinstatement_date: null,
      }
    : {
        ein: fields[0],
        code: fields[8] || null,
        effective_date: fields[9] || null,
        posting_date: fields[10] || null,
        reinstatement_date: fields[11] || null,
      };
}
