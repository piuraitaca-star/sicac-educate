interface MetricsData {
  totalStudents: number;
  activeCourses?: number;
}

export interface GestionMetrics extends MetricsData {
  graduates: number;
  newEnrollments: number;
}

export interface TeacherMetrics extends MetricsData {
  totalCourses: number;
  attendanceAverage: number;
}
