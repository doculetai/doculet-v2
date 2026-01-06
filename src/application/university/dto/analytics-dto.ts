
/**
 * University Analytics DTOs
 */

export interface UniversityAnalyticsDTO {
  overview: {
    totalApplications: number;
    applicationsChange: number;
    verificationsCompleted: number;
    verificationsChange: number;
    activeStudents: number;
    studentsChange: number;
    pendingReviews: number;
    pendingChange: number;
  };
  applicationsByStatus: Array<{
    status: string;
    count: number;
  }>;
  applicationsOverTime: Array<{
    date: string;
    count: number;
  }>;
  topPrograms: Array<{
    programId: string;
    programName: string;
    applicationCount: number;
  }>;
  demographics: {
    byCountry: Array<{
      country: string;
      count: number;
    }>;
  };
}
