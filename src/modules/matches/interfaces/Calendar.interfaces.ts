/** Respuesta de GET /Calendar: fases → series → jornadas → partidos. */
export interface CalendarStage {
  calendar_stage: number;
  listCalendarFull: CalendarStageModality[];
}

export interface CalendarStageModality {
  stage_category_id: string;
  category_id: string;
  category_name: string;
  modality_id: string;
  modality_name: string;
  listCalendarFull: CalendarFull[];
}

export interface CalendarFull {
  jornada: number;
  listCalendarDetails: CalendarFullDetails[];
}

export interface CalendarFullDetails {
  calendar_id: string;
  calendar_date: string;
  team_local_id: string;
  team_visitor_id: string;
  calendar_group: string;
  team_local_logo: string;
  team_visitor_logo: string;
  team_nameL: string;
  team_nameV: string;
  calendar_goalloc: number;
  calendar_goalvis: number;
  calendar_goalloc_penal: number;
  calendar_goalvis_penal: number;
  calendar_hour: string;
  calendar_stage: number;
  calendar_state: number;
  stadium_id: string;
  stadium_name: string;
  calendar_day_origin: number | null;
  reschedule_reason: string;
}
