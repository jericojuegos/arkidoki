export interface PluginConfig {
  projectName: string;
  projectSlug: string;
  pluginTitle: string;
  projectConst: string; // SITESYNC
  projectNamespace: string; // MyProjectName
  pluginDescription: string;
  pluginVersion: string;
  authorName: string;
  authorUri: string;
  architecture: 'independent' | 'hybrid' | 'spa';
  modules: ModuleConfig[];
  reactOptions: ReactOptions;
  buildApproach: 'tangible' | 'standard'; // Added
  dependencies: DependenciesConfig;
  runtime: RuntimeStrategyConfig;
}

export interface DependenciesConfig {
  tangibleFields: boolean; // Use Tangible Fields library
}

export interface RuntimeStrategyConfig {
  react: 'wp' | 'bundled' | 'hybrid';
  ui: 'wp-components' | 'custom' | 'mantine' | 'radix';
  outputStyle: 'jsx' | 'createElement';
}

export type StorageType =
  | 'object_cache'
  | 'post_meta'
  | 'wp_options' // Keep for backward compatibility (maps to array)
  | 'wp_options_array'
  | 'wp_options_single'
  | 'wp_options_per_item'
  | 'user_meta'
  | 'term_meta'
  | 'transient'
  | 'custom_table'
  | 'json_file';

export interface ModuleFeatures {
  creatable: boolean;  // Show "Create" button and create modal mode
  editable: boolean;   // Show "Edit" action and edit modal mode
  viewable: boolean;   // Show "View" action and view modal mode
  deletable: boolean;  // Show "Delete" action
  testable: boolean;   // Show "Test" action
}

export interface ModuleConfig {
  name: string; // "Logger", "Sync"
  slug: string; // "logger", "sync"
  storage?: StorageType;
  columns: ColumnConfig[];
  features?: ModuleFeatures; // Optional for backward compatibility
}

export interface ColumnConfig {
  header: string;
  accessorKey: string;
  width?: number;
  type?: 'text' | 'date' | 'status' | 'boolean';
}

export interface ReactOptions {
  pagination: boolean;
  paginationStyle: 'simple' | 'v2' | 'v3';
  filters: boolean;
  detailsModal: boolean;
  search: boolean;
  searchType: 'explicit' | 'live';
  tableOptions: TableOptions;
  loadingOptions: LoadingOptions;
  dataFetching?: 'none' | 'react-query'; // Added
}

export interface TableOptions {
  responsive: boolean;
  styleModifiers: string[]; // 'striped', 'bordered', 'compact', 'dark'
}

export interface LoadingOptions {
  initial: 'skeleton' | 'spinner' | 'none';
  refreshOverlay: boolean;
  buttonLoading: boolean;
  emptyState: 'simple' | 'illustration';
}

export interface GeneratedFile {
  name: string;
  path: string;
  content: string;
  language: 'php' | 'typescript' | 'javascript' | 'json' | 'scss';
  styleContent?: string; // Optional SCSS content for TSX files
  stylePath?: string; // Optional SCSS file path
}
