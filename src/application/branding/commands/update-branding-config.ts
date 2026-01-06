/**
 * Update Branding Configuration Command
 *
 * Updates branding configuration (admin only).
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { ColorPalette } from '@/domain/shared/branding/value-objects/color-palette'
import { FontConfig } from '@/domain/shared/branding/value-objects/font-config'
import type { IBrandingConfigRepository, BrandingConfig } from '@/domain/shared/branding/repositories'
import type { BrandingConfigDTO } from '../dto'
import { mapBrandingConfigToDTO } from '../queries/mappers'

/**
 * Command to update branding configuration
 */
export class UpdateBrandingConfigCommand extends BaseCommand<BrandingConfigDTO> {
  readonly commandType = 'branding.updateBrandingConfig'

  constructor(
    readonly colors?: {
      primary?: string
      secondary?: string
      accent?: string
      background?: string
      text?: string
      muted?: string
    },
    readonly fonts?: {
      primary?: string
      secondary?: string
      mono?: string
    },
    readonly logoBasePath?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for UpdateBrandingConfigCommand
 */
export class UpdateBrandingConfigHandler
  implements ICommandHandler<UpdateBrandingConfigCommand, BrandingConfigDTO>
{
  readonly handlesCommand = 'branding.updateBrandingConfig'

  constructor(private readonly repository: IBrandingConfigRepository) {}

  async execute(command: UpdateBrandingConfigCommand): Promise<Result<BrandingConfigDTO, ApplicationError>> {
    try {
      // Get existing config
      const existingConfig = await this.repository.getConfig()

      if (!existingConfig) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.NOT_FOUND,
            'Branding configuration not found. Create it first.'
          )
        )
      }

      // Update colors if provided
      let colors = existingConfig.colors
      if (command.colors) {
        const colorResult = ColorPalette.create({
          primary: command.colors.primary ?? existingConfig.colors.primary,
          secondary: command.colors.secondary ?? existingConfig.colors.secondary,
          accent: command.colors.accent ?? existingConfig.colors.accent,
          background: command.colors.background ?? existingConfig.colors.background,
          text: command.colors.text ?? existingConfig.colors.text,
          muted: command.colors.muted ?? existingConfig.colors.muted,
        })

        if (!Result.isOk(colorResult)) {
          return Result.fail(
            new ApplicationError(
              AppErrorCodes.APP_VALIDATION_ERROR,
              `Invalid color palette: ${colorResult.error.message}`
            )
          )
        }

        colors = colorResult.value
      }

      // Update fonts if provided
      let fonts = existingConfig.fonts
      if (command.fonts) {
        const fontResult = FontConfig.create({
          primary: command.fonts.primary ?? existingConfig.fonts.primary,
          secondary: command.fonts.secondary ?? existingConfig.fonts.secondary,
          mono: command.fonts.mono ?? existingConfig.fonts.mono,
        })

        if (!Result.isOk(fontResult)) {
          return Result.fail(
            new ApplicationError(
              AppErrorCodes.APP_VALIDATION_ERROR,
              `Invalid font configuration: ${fontResult.error.message}`
            )
          )
        }

        fonts = fontResult.value
      }

      // Update logo base path if provided
      const logoBasePath = command.logoBasePath ?? existingConfig.logoBasePath

      // Create updated config (preserve existing branding specs)
      const updatedConfig: BrandingConfig = {
        colors,
        fonts,
        logoBasePath,
        faviconSpec: existingConfig.faviconSpec,
        placementRules: existingConfig.placementRules,
        emailBranding: existingConfig.emailBranding,
        pdfBranding: existingConfig.pdfBranding,
        errorPageBranding: existingConfig.errorPageBranding,
      }

      // Save updated config
      await this.repository.saveConfig(updatedConfig)

      // Return DTO
      const dto = mapBrandingConfigToDTO(updatedConfig)
      return Result.ok(dto)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          `Failed to update branding configuration: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}

