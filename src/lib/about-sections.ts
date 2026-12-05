export const ABOUT_SECTION_TYPES = [
  { value: "INTRO", label: "Company introduction" },
  { value: "CHAIRMAN", label: "Chairman's message" },
  { value: "PHILOSOPHY", label: "Investment philosophy" },
  { value: "SELECTION", label: "Property selection" },
  { value: "EXPERTISE", label: "Our expertise" },
  { value: "TEAM", label: "Our people" },
  { value: "COMMITMENT", label: "Client commitment" },
  { value: "VISION_MISSION", label: "Vision and mission" },
  { value: "VALUES", label: "Our values" },
  { value: "CLOSING", label: "Closing section" },
] as const;

export const ADDABLE_ABOUT_SECTION_TYPES = ABOUT_SECTION_TYPES;

export const ABOUT_HERO_DESTINATIONS = [
  { value: "", label: "No button", buttonLabel: "" },
  { value: "/contact", label: "Contact page", buttonLabel: "Speak to an Advisor" },
  { value: "/properties", label: "Properties page", buttonLabel: "Browse properties" },
] as const;

export type AboutSectionType = (typeof ABOUT_SECTION_TYPES)[number]["value"];
export type AddableAboutSectionType = AboutSectionType;
export type AboutSectionItem = { title: string; description: string };

export type AboutSection = {
  id: string;
  type: AboutSectionType;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  buttonLabel: string;
  buttonDestination: string;
  items: AboutSectionItem[];
  order: number;
};

export type AboutSectionDraft = Omit<AboutSection, "id"> & { id?: string };

export const DEFAULT_ABOUT_SECTIONS: AboutSectionDraft[] = [
  {
    type: "INTRO",
    title: "A Different Perspective on Real Estate.",
    description:
      "We look beyond the property. We look at what it can become.\n\nAt Najm Estates, our work begins long before we recommend a property. We study markets, identify emerging destinations, evaluate developments and seek opportunities where price, quality, location and long-term potential come together.\n\nFrom Saudi Arabia to carefully selected international markets, we help individuals, families and investors acquire properties aligned with their ambitions.\n\nWe are not here to simply find you a property.\nWe are here to help you find one worth owning.",
    image: "/images/office.jpg",
    imageAlt: "Najm Estates architecture",
    buttonLabel: "",
    buttonDestination: "",
    items: [],
    order: 1,
  },
  {
    type: "CHAIRMAN",
    title: "Building a Business Around People.",
    description:
      "The foundation of Najm Estates is a simple belief: when we put our clients' interests at the centre of our decisions, meaningful and lasting success follows.\n\nReal estate is a deeply personal decision. Behind every purchase is an ambition, a family, a financial objective or a vision for the future. Understanding that responsibility shapes how we operate, how we select opportunities and how we serve our clients.\n\nMy ambition for Najm Estates is to build an institution that earns confidence through its actions, maintains the highest professional standards and develops relationships that extend across generations.\n\nWe want our clients to remember not only the property they purchased, but also the people who guided them through the journey.\n\nChairman\nNajm Estates",
    image: "",
    imageAlt: "Portrait of the Chairman of Najm Estates",
    buttonLabel: "",
    buttonDestination: "",
    items: [],
    order: 2,
  },
  {
    type: "PHILOSOPHY",
    title: "Analysis. Value. Perspective.",
    description:
      "We believe successful real estate acquisition begins with understanding value rather than simply looking at price.\n\nOur focus is on identifying undervalued assets, emerging markets and quality developments with compelling long-term fundamentals.",
    image: "",
    imageAlt: "",
    buttonLabel: "",
    buttonDestination: "",
    items: [
      {
        title: "Analysis Before Recommendation",
        description: "Every opportunity deserves careful evaluation before it reaches our clients.",
      },
      {
        title: "Value Before Price",
        description:
          "We look beyond the acquisition cost to consider quality, location, market potential and long-term ownership benefits.",
      },
      {
        title: "Relationships Before Transactions",
        description:
          "Our recommendations begin with the client's objectives, not the immediate sale.",
      },
    ],
    order: 3,
  },
  {
    type: "SELECTION",
    title: "How We Select Properties",
    description:
      "Not every property represents the right opportunity. Our selection approach considers six essential fundamentals. Our objective is to help buyers understand not only what they are purchasing, but why it deserves their consideration.",
    image: "",
    imageAlt: "",
    buttonLabel: "",
    buttonDestination: "",
    items: [
      { title: "Location & future development", description: "" },
      { title: "Developer credibility", description: "Track record and delivery." },
      { title: "Architecture & lifestyle", description: "Quality of design and living." },
      { title: "Pricing & market position", description: "" },
      { title: "Payment flexibility", description: "Affordability and payment terms." },
      { title: "Rental & long-term value", description: "" },
    ],
    order: 4,
  },
  {
    type: "EXPERTISE",
    title: "Knowledge That Makes a Difference.",
    description:
      "We simplify complex markets, helping our clients make decisions with greater clarity and confidence.",
    image: "",
    imageAlt: "",
    buttonLabel: "",
    buttonDestination: "",
    items: [
      { title: "Saudi & international real estate", description: "" },
      { title: "Freehold & off-plan developments", description: "" },
      { title: "Luxury residential properties", description: "" },
      { title: "Emerging markets & investments", description: "" },
      { title: "International ownership guidance", description: "" },
      { title: "Acquisition & transaction support", description: "" },
    ],
    order: 5,
  },
  {
    type: "TEAM",
    title: "Professional Minds. A Personal Approach.",
    description:
      "The quality of a real estate company is ultimately reflected in the people who represent it.\n\nAt Najm Estates, we place particular importance on advisor training, market intelligence, communication skills and professional conduct. Our advisors are expected to understand the market, know the properties they represent and, above all, understand the people they serve.\n\nEvery client deserves informed guidance, thoughtful recommendations, responsive communication and a genuinely personalized experience.",
    image: "",
    imageAlt: "Najm Estates professional team",
    buttonLabel: "",
    buttonDestination: "",
    items: [],
    order: 6,
  },
  {
    type: "COMMITMENT",
    title: "From the First Conversation to Beyond Ownership.",
    description:
      "Purchasing property in another country should not feel complicated or uncertain. Whether you are buying locally or from thousands of miles away, our commitment is to make your journey straightforward, transparent and professionally managed.\n\nFor us, a completed transaction is the beginning of a long-term relationship.",
    image: "",
    imageAlt: "",
    buttonLabel: "",
    buttonDestination: "",
    items: [
      {
        title: "Before Purchase",
        description:
          "Understand your objectives, explore suitable opportunities and provide the information necessary to make an informed decision.",
      },
      {
        title: "During Purchase",
        description:
          "Guide you through property selection, payment arrangements, documentation and the acquisition process.",
      },
      {
        title: "Beyond Purchase",
        description:
          "Maintain our relationship and assist with relevant post-purchase requirements and future property needs.",
      },
    ],
    order: 7,
  },
  {
    type: "VISION_MISSION",
    title: "Our Vision & Mission",
    description: "",
    image: "",
    imageAlt: "",
    buttonLabel: "",
    buttonDestination: "",
    items: [
      {
        title: "Our Vision",
        description:
          "To build an internationally respected real estate advisory institution that transforms the way people discover, evaluate and acquire property.",
      },
      {
        title: "Our Mission",
        description:
          "To identify meaningful real estate opportunities and empower our clients to make informed decisions through market intelligence, professional advisory and exceptional personal service.",
      },
    ],
    order: 8,
  },
  {
    type: "VALUES",
    title: "Our Values",
    description: "",
    image: "",
    imageAlt: "",
    buttonLabel: "",
    buttonDestination: "",
    items: [
      { title: "Intelligence", description: "We understand before we recommend." },
      { title: "Integrity", description: "We earn trust through our actions." },
      { title: "Excellence", description: "We hold ourselves to high professional standards." },
      {
        title: "Accountability",
        description: "We take responsibility for the guidance we provide.",
      },
      { title: "Relationships", description: "We think beyond the transaction." },
    ],
    order: 9,
  },
  {
    type: "CLOSING",
    title: "Your Future. Thoughtfully Considered.",
    description:
      "Wherever you are in the world, whatever your ambition, we are here to help you explore the possibilities.\n\nNajm Estates\nReal Estate. Value. Relationships.",
    image: "/images/office.jpg",
    imageAlt: "Najm Estates architecture",
    buttonLabel: "Speak to an Advisor",
    buttonDestination: "/contact",
    items: [],
    order: 10,
  },
];
