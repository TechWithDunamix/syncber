// site data types

export type Social = {
  social: string;
  link: string;
  icon: string;
};

export type DocsSiteData = {
  title: string;
  description: string;
  navSocials: Social[] | undefined;
  footerSocials: Social[] | undefined;
  defaultImage: {
    src: string;
    alt: string;
  };
  author: {
    name: string;
    email?: string; // where people can write to you (shown in the legal pages when set)
    twitter?: string; // used for twitter cards when sharing on X
  };
};

// --------------------------------------------------------
// nav data types
export interface navLinkItem {
  text: string;
  link: string;
  newTab?: boolean; // adds target="_blank" rel="noopener noreferrer" to link
}

export interface navDropdownItem {
  text: string;
  /** Array of dropdown link items */
  items: navLinkItem[];
  /** Optional icon name for the dropdown trigger */
  icon?: string;
}

export type navItem = navLinkItem | navDropdownItem;

// --------------------------------------------------------
// site settings types
export interface DocsSiteSettingsProps {
  useViewTransitions?: boolean;
  copyLinkButtons?: boolean;
  pagination?: boolean;
  useAnimations?: boolean;
  docsRoute?: string;
}

// --------------------------------------------------------
// documentation section types
export interface DocsSection {
  /**
   * Unique identifier for the section. This should match the folder name under src/data/docs/
   */
  id: string;
  /**
   * Display title for the section
   */
  title: string;
  /**
   * Optional nested child sections (e.g., phases containing modules)
   */
  children?: DocsSection[];
}

/**
 * Configuration for a documentation tab
 */
export interface DocsTab {
  /**
   * Unique identifier for the tab
   */
  id: string;
  /**
   * Display title for the tab
   */
  title: string;
  /**
   * Description of the tab (optional)
   */
  description?: string;
  /**
   * Icon for the tab (optional)
   */
  icon?: string;
  /**
   * Ordered list of sidebar sections for this tab
   * The order determines the display order in navigation
   */
  sections: DocsSection[];
}

export interface DocsSidebarNavData {
  tabs: DocsTab[];
}

// --------------------------------------------------------
