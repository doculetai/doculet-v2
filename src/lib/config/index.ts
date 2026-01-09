// src/lib/config/index.ts

import { localMediatorInstance } from '@/shared/container';
import { GetInstitutionThemeByHostnameQuery } from '@/application/institution/queries/get-institution-theme-by-hostname';
import { Theme } from '@/domain/institution/value-objects/theme';

export type ThemeConfig = Theme; // ThemeConfig now directly maps to the Domain Theme object

/**
 * Retrieves the active theme configuration based on the provided hostname.
 * It queries the application layer to find the corresponding institution's theme.
 * Falls back to a default theme if no institution is found for the hostname.
 *
 * @param {string} hostname The hostname of the current request.
 * @returns {Promise<ThemeConfig>} The active theme configuration.
 */
export async function getActiveThemeConfig(hostname: string): Promise<ThemeConfig> {
  const query = new GetInstitutionThemeByHostnameQuery(hostname);
  const theme = await localMediatorInstance.query<GetInstitutionThemeByHostnameQuery, Theme>(query);

  if (!theme) {
    console.warn(
      `Warning: No theme found for hostname "${hostname}". Falling back to default theme.`,
    );
    return Theme.createDefault();
  }

  return theme;
}

