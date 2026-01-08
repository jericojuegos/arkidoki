import type { PluginConfig } from '../../../types';

export const buildApiClientTemplate = (config: PluginConfig): string => {
    const projectCamelSlug = config.projectSlug.replace(/-([a-z])/g, (g) => g[1].toUpperCase());
    return `export const apiFetch = (window as any).wp.apiFetch;
export const API_BASE = window.${projectCamelSlug}Data?.apiUrl || '${config.projectSlug}/v1';

`;
};