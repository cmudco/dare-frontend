// Mirrors assistant/constants.py and users/constants.py on the backend.

/** Important suggestions may open as a card; tips only light the dot. */
export enum SuggestionLevel {
  IMPORTANT = 'important',
  TIP = 'tip',
}

export enum SuggestionActionType {
  ASK = 'ask',
  OPEN = 'open',
  TOUR = 'tour',
  /** The server writes the change into Ask DARE as a card. */
  PREPARE = 'prepare',
}

export enum SuggestionAnswer {
  ACCEPTED = 'accepted',
  DISMISSED = 'dismissed',
  /** Turns off every suggestion of the same kind. */
  MUTED = 'muted',
}

/** How Ask DARE raises what it noticed without being asked. */
export enum ProactiveHelp {
  SUGGEST = 'suggest',
  QUIET = 'quiet',
  OFF = 'off',
}
