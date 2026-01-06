/**
 * Upload Favicon Command
 *
 * Generates favicon sizes and uploads to CDN.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { FaviconSpec } from '@/domain/shared/branding/value-objects/favicon-spec'
import type { IBrandingConfigRepository, BrandingConfig } from '@/domain/shared/branding/repositories'
import type { FaviconConfigDTO } from '../dto'
import { mapFaviconSpecToDTO } from '../queries/mappers'

/**
 * Command to upload favicon
 */
export class UploadFaviconCommand extends BaseCommand<FaviconConfigDTO> {
  readonly commandType = 'branding.uploadFavicon'

  constructor(
    readonly file: {
      buffer: Buffer
      mimeType: string
      originalName: string
    },
    readonly sizes: Array<{ width: number; height: number }> = [
      { width: 16, height: 16 },
      { width: 32, height: 32 },
      { width: 192, height: 192 },
      { width: 512, height: 512 },
    ],
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for UploadFaviconCommand
 */
export class UploadFaviconHandler
  implements ICommandHandler<UploadFaviconCommand, FaviconConfigDTO>
{
  readonly handlesCommand = 'branding.uploadFavicon'

  constructor(
    private readonly repository: IBrandingConfigRepository,
    private readonly faviconGenerator: {
      generateSizes: (
        file: { buffer: Buffer; mimeType: string },
        sizes: Array<{ width: number; height: number }>
      ) => Promise<Array<{ width: number; height: number; path: string }>>
      generateAppleTouchIcon: (file: { buffer: Buffer; mimeType: string }) => Promise<string>
    },
    private readonly assetStorage: {
      uploadFavicon: (file: { buffer: Buffer; mimeType: string }, path: string) => Promise<string>
    }
  ) {}

  async execute(command: UploadFaviconCommand): Promise<Result<FaviconConfigDTO, ApplicationError>> {
    try {
      // Validate file
      if (!command.file.buffer || command.file.buffer.length === 0) {
        return Result.fail(
          new ApplicationError(AppErrorCodes.APP_VALIDATION_ERROR, 'Favicon file is required')
        )
      }

      // Validate mime type
      const allowedMimeTypes = ['image/png', 'image/x-icon', 'image/vnd.microsoft.icon']
      if (!allowedMimeTypes.includes(command.file.mimeType)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Invalid file type. Allowed types: ${allowedMimeTypes.join(', ')}`
          )
        )
      }

      // Generate favicon sizes
      const faviconSizes = await this.faviconGenerator.generateSizes(command.file, command.sizes)

      // Generate apple touch icon
      const appleTouchIconPath = await this.faviconGenerator.generateAppleTouchIcon(command.file)

      // Upload all sizes to storage
      const uploadedSizes = await Promise.all(
        faviconSizes.map(async (size) => {
          const path = await this.assetStorage.uploadFavicon(command.file, `favicon-${size.width}x${size.height}.png`)
          return {
            width: size.width,
            height: size.height,
            path,
          }
        })
      )

      // Create favicon spec
      const faviconSpecResult = FaviconSpec.create({
        sizes: uploadedSizes,
        appleTouchIcon: appleTouchIconPath,
        manifestPath: '/manifest.json',
      })

      if (!Result.isOk(faviconSpecResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Invalid favicon spec: ${faviconSpecResult.error.message}`
          )
        )
      }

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

      // Update favicon spec in config
      const updatedConfig: BrandingConfig = {
        ...existingConfig,
        faviconSpec: faviconSpecResult.value,
      }

      await this.repository.saveConfig(updatedConfig)

      // Return DTO
      const dto = mapFaviconSpecToDTO(faviconSpecResult.value)
      return Result.ok(dto)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          `Failed to upload favicon: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}

