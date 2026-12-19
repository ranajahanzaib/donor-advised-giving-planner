export const sponsors: Record<
  string,
  {
    url: string;
    source: string;
    minimum: number | null;
    verified: string;
    instructions: string;
  }
> = {
  "Fidelity Charitable": {
    url: "https://www.fidelitycharitable.org/",
    source:
      "https://www.fidelitycharitable.org/giving-account-guide/recommending-a-grant.html",
    minimum: null,
    verified: "2026-12-19",
    instructions:
      "Sign in to your Giving Account and choose the grant recommendation option.",
  },
  DAFgiving360: {
    url: "https://www.dafgiving360.org/",
    source: "https://www.dafgiving360.org/content/how-to-recommend-grant",
    minimum: 5000,
    verified: "2026-12-19",
    instructions: "Sign in and select Grant to Charity.",
  },
  "Vanguard Charitable": {
    url: "https://www.vanguardcharitable.org/",
    source: "https://www.vanguardcharitable.org/quick-start-guide",
    minimum: 50000,
    verified: "2026-12-19",
    instructions:
      "Sign in to your account and find the grant recommendation workflow.",
  },
  "National Philanthropic Trust": {
    url: "https://www.nptrust.org/",
    source:
      "https://www.nptrust.org/wp-content/uploads/2024/09/Grant-Recommendation-NPT.pdf",
    minimum: 25000,
    verified: "2026-12-19",
    instructions: "Use your donor portal and select Recommend a Grant.",
  },
  Other: {
    url: "",
    source: "",
    minimum: null,
    verified: "",
    instructions: "Visit your sponsor directly.",
  },
};
