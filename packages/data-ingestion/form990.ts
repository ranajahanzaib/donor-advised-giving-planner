import { XMLParser, XMLValidator } from "fast-xml-parser";
import { normalizeEin } from "../charity-matcher";
export function parse990(xml: string) {
  if (xml.length > 30_000_000 || /<!DOCTYPE|<!ENTITY/i.test(xml))
    throw Error("Unsupported XML");
  if (XMLValidator.validate(xml) !== true) throw Error("Invalid XML");
  const parser = new XMLParser({
    removeNSPrefix: true,
    parseTagValue: false,
    processEntities: false,
    ignoreAttributes: true,
  });
  const data = parser.parse(xml) as {
    Return?: {
      ReturnHeader?: { Filer?: { EIN?: string }; TaxYr?: string };
      ReturnData?: Record<string, Record<string, unknown>>;
    };
  };
  const header = data.Return?.ReturnHeader,
    body = data.Return?.ReturnData;
  const form = body?.IRS990 || body?.IRS990EZ;
  if (!header?.Filer?.EIN || !header.TaxYr || !form)
    throw Error("Expected Form 990 or 990-EZ");
  const year = header.TaxYr.trim();
  if (!/^\d{4}$/.test(year)) throw Error("Invalid tax year");
  const numeric = (v: unknown) =>
    typeof v === "string" &&
    /^-?\d+$/.test(v.trim()) &&
    Number.isSafeInteger(Number(v))
      ? Number(v)
      : null;
  const assets = form.Form990TotalAssetsGrp as { EOYAmt?: unknown } | undefined;
  return {
    ein: normalizeEin(header.Filer.EIN),
    year,
    revenue: numeric(form.CYTotalRevenueAmt ?? form.TotalRevenueAmt),
    expenses: numeric(form.CYTotalExpensesAmt ?? form.TotalExpensesAmt),
    assets: numeric(form.TotalAssetsEOYAmt ?? assets?.EOYAmt),
  };
}
