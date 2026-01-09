// src/shared/types.ts

export const TYPES = {
  // Repositories
  IInstitutionRepository: Symbol.for('IInstitutionRepository'),

  // Query Handlers
  GetInstitutionThemeByHostnameHandler: Symbol.for('GetInstitutionThemeByHostnameHandler'),

  // Application Services (if any generic ones, e.g., Logger, Cache)
  // Mediator: Symbol.for('IMediator'), // Assuming a global mediator instance
};
