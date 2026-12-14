import type { DocsSiteData } from "../types/configDataTypes";

const docsSiteData: DocsSiteData = {
  title: "Skillber",
  description:
    "A comprehensive skill-building platform covering IAM & PAM, cyber security and SOC analyst, full stack development, Python, cloud engineering, data science, DevOps, mobile app development, and electronic health records management.",
  navSocials: [],
  footerSocials: [],
  // default image for meta tags if the page doesn't have an image already
  defaultImage: {
    src: "/images/skillber-og.svg",
    alt: "Skillber — Build In-Demand Tech Skills",
  },
  // Your information for SEO purposes
  author: {
    name: "Skillber",
  },
};

export default docsSiteData;
