export interface KeyValue {
  key: string;
  label: string;
}

export interface oAuthIn {
  username: string;
  password: string;
}

export interface oListCategories {
  category: KeyValue;
  listChampionships: KeyValue[];
}

export interface oListInit {
  league: KeyValue;
  league_logo: string;
  listCategories: oListCategories[];
}

/** Respuesta de GET /Auth. Los permisos se agregan cuando un módulo los use. */
export interface oAuth {
  user_id: string;
  firstName: string;
  lastName: string;
  championship_id: string;
  league_id: string;
  rol_id: string;
  championship_teams: number;
  championship_day: number;
  championship_stage: number;
}

/** Lo que el usuario eligió al entrar. */
export interface ChampionshipSelection {
  league: KeyValue;
  category: KeyValue;
  championship: KeyValue;
}

/** Datos que se guardan en el teléfono para abrir la app sin conexión. */
export interface Session {
  userId: string;
  fullName: string;
  championshipId: string;
  championshipDay: number;
  championshipStage: number;
  leagueName: string;
  categoryName: string;
  championshipName: string;
}
