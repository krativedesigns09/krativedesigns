export interface SiteSettings {
  brand: { name: string; tagline: string };
  payment: {
    enabled: boolean;
    amount: number;
    currency: string;
    upiId: string;
    upiLink: string;
    qrImageUrl: string;
    instructions: string;
    contactNote: string;
  };
  donation: {
    enabled: boolean;
    title: string;
    message: string;
    buttonText: string;
    dismissText: string;
    paytmUrl: string;
    upiId: string;
    qrImageUrl: string;
    frequency: "always" | "once" | "daily";
  };
  ads: {
    publisherId: string;
    autoAdsCode: string;
    homepageEnabled: boolean;
    resumeEnabled: boolean;
    footerEnabled: boolean;
    mobileEnabled: boolean;
    desktopEnabled: boolean;
    resourcesPageEnabled: boolean;
    faqPageEnabled: boolean;
    headerAdUnit: string;
    inContentAdUnit: string;
    footerAdUnit: string;
  };
  seo: {
    title: string;
    description: string;
    keywords: string;
    siteUrl: string;
    ogImage: string;
  };
  organization: {
    name: string;
    url: string;
    logoUrl: string;
    twitterHandle: string;
    facebookUrl: string;
    linkedinUrl: string;
  };
  analytics: { googleAnalyticsId: string };
  features: { resumeHistory: boolean; autoSave: boolean; feedback: boolean };
  content: {
    about: string;
    privacy: string;
    terms: string;
    disclaimer: string;
    contactEmail: string;
  };
  announcement: { enabled: boolean; message: string };
}

export const defaultSettings: SiteSettings = {
  brand: {
    name: "Resume Builder Pro",
    tagline: "Build an ATS-friendly resume in minutes.",
  },
  payment: {
    enabled: false,
    amount: 49,
    currency: "INR",
    upiId: "",
    upiLink: "",
    qrImageUrl: "",
    instructions:
      'Pay the amount shown above using any UPI app (PhonePe, Google Pay, Paytm, BHIM). After paying, click "I Have Made Payment" and submit your Transaction ID (UTR) for verification.',
    contactNote:
      "Need help? Reach out on Instagram @krative_designs09 with your email, resume name and Transaction ID.",
  },
  donation: {
    enabled: true,
    title: "Enjoying the tool?",
    message:
      "This resume builder is free. If it helped you, consider supporting the project.",
    buttonText: "Support Project",
    dismissText: "Maybe later",
    paytmUrl: "",
    upiId: "",
    qrImageUrl: "",
    frequency: "always",
  },
  ads: {
    publisherId: "ca-pub-2486019032025370",
    autoAdsCode: "",
    homepageEnabled: false,
    resumeEnabled: false,
    footerEnabled: false,
    mobileEnabled: true,
    desktopEnabled: true,
    resourcesPageEnabled: false,
    faqPageEnabled: false,
    headerAdUnit: "",
    inContentAdUnit: "",
    footerAdUnit: "",
  },
  seo: {
    title: "Resume Builder Pro — ATS-friendly resumes in minutes",
    description: "Generate a clean ATS-friendly resume tailored to you.",
    keywords: "resume builder, ATS resume, cv builder",
    siteUrl: "https://krativeresume.lovable.app",
    ogImage: "",
  },
  organization: {
    name: "Resume Builder Pro",
    url: "https://krativeresume.lovable.app",
    logoUrl: "",
    twitterHandle: "",
    facebookUrl: "",
    linkedinUrl: "",
  },
  analytics: { googleAnalyticsId: "" },
  features: { resumeHistory: true, autoSave: true, feedback: true },
  content: {
    about: "We help job seekers create clean, ATS-friendly resumes.",
    privacy:
      "We respect your privacy. Your resume data is stored securely in your account.",
    terms: "By using this service you agree to use it responsibly.",
    disclaimer:
      "Information provided is for general purposes. We do not guarantee employment.",
    contactEmail: "harmanbirsingh200@gmail.com",
  },
  announcement: { enabled: false, message: "" },
};