import { it, expect } from "vitest";
import { parse990 } from "../packages/data-ingestion/form990";
it("extracts 990-EZ financials without assuming missing values", () => {
  const xml =
    "<Return><ReturnHeader><Filer><EIN>012345678</EIN></Filer><TaxYr>2024</TaxYr></ReturnHeader><ReturnData><IRS990EZ><TotalRevenueAmt>12000</TotalRevenueAmt><TotalExpensesAmt>9000</TotalExpensesAmt><Form990TotalAssetsGrp><EOYAmt>100</EOYAmt></Form990TotalAssetsGrp></IRS990EZ></ReturnData></Return>";
  expect(parse990(xml)).toEqual({
    ein: "012345678",
    year: "2024",
    revenue: 12000,
    expenses: 9000,
    assets: 100,
  });
});
it("rejects XML entities", () =>
  expect(() =>
    parse990('<!DOCTYPE Return [<!ENTITY x "abc">]><Return/>'),
  ).toThrow());
