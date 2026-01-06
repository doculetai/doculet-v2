/**
 * Upload Logo Command
 *
 * Uploads logo to CDN and updates configuration.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { LogoSpec, LogoVariant } from '@/domain/shared/branding/value-objects/logo-spec'
import { BrandingContextType } from '@/domain/shared/branding/value-objects/branding-context'
import type { IBrandingConfigRepository, BrandingConfig } from '@/domain/shared/branding/repositories'
import type { LogoConfigDTO } from '../dto'
import { mapLogoSpecToDTO } from '../queries/mappers'

/**
 * Command to upload logo
 */
export class UploadLogoCommand extends BaseCommand<LogoConfigDTO> {
  readonly commandType = 'branding.uploadLogo'

  constructor(
    readonly file: {
      buffer: Buffer
      mimeType: string
      originalName: string
    },
    readonly variant: LogoVariant = LogoVariant.DEFAULT,
    readonly context?: BrandingContextType,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for UploadLogoCommand
 */
export class UploadLogoHandler implements ICommandHandler<UploadLogoCommand, LogoConfigDTO> {
  readonly handlesCommand = 'branding.uploadLogo'

  constructor(
    private readonly repository: IBrandingConfigRepository,
    private readonly assetStorage: {
      uploadLogo: (file: { buffer: Buffer; mimeType: string; originalName: string }) => Promise<string>
    }
  ) {}

  async execute(command: UploadLogoCommand): Promise<Result<LogoConfigDTO, ApplicationError>> {
    try {
      // Validate file
      if (!command.file.buffer || command.file.buffer.length === 0) {
        return Result.fail(
          new ApplicationError(AppErrorCodes.APP_VALIDATION_ERROR, 'Logo file is required')
        )
      }

      // Validate mime type
      const allowedMimeTypes = ['image/png', 'image/svg+xml', 'image/jpeg', 'image/jpg']
      if (!allowedMimeTypes.includes(command.file.mimeType)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Invalid file type. Allowed types: ${allowedMimeTypes.join(', ')}`
          )
        )
      }

      // Upload to CDN/storage
      const logoPath = await this.assetStorage.uploadLogo(command.file)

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

      // Update logo base path in config
      const updatedConfig: BrandingConfig = {
        ...existingConfig,
        logoBasePath: logoPath,
      }

      await this.repository.saveConfig(updatedConfig)

      // Create logo spec (default dimensions, can be overridden by placement rules)
      const logoSpecResult = LogoSpec.create({
        path: logoPath,
        width: 32,
        height: 32,
        altText: 'Doculet',
        variant: command.variant,
      })

      if (!Result.isOk(logoSpecResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Invalid logo spec: ${logoSpecResult.error.message}`
          )
        )
      }

      const dto = mapLogoSpecToDTO(logoSpecResult.value, command.context)
      return Result.ok(dto)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          `Failed to upload logo: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}

