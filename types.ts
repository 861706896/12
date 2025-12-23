
export enum GameState {
  LOGO_ANIMATION = 'LOGO_ANIMATION',
  INITIAL_QUESTION = 'INITIAL_QUESTION',
  STORY_INTRO = 'STORY_INTRO',
  GAMEPLAY = 'GAMEPLAY',
  ENDING = 'ENDING'
}

export enum GamePhase {
  OBSERVE = 'OBSERVE',
  ENCODE = 'ENCODE',
  FEEDBACK = 'FEEDBACK',
  PUZZLE = 'PUZZLE',
  HARVEST = 'HARVEST',
  CARD_BATTLE = 'CARD_BATTLE' // Specific for Chapter 2
}

export enum Chapter {
  CH1_PROXIMA = '章1: 光年之外的观众',
  CH2_EARTH_2025 = '章2: 逆熅塔的建立',
  CH3_EARTH_2026 = '章3: 给过去写一封遗书'
}

export enum CardCategory {
  RED_SCENE = 'RED_SCENE',
  BLUE_CHARACTER = 'BLUE_CHARACTER',
  YELLOW_CONCEPT = 'YELLOW_CONCEPT'
}

export enum CardEffect {
  REFLECT = 'REFLECT',     // Mirror to bounce light
  PURIFY = 'PURIFY',       // Direct damage to White Erosion
  BUILD = 'BUILD',         // Increase Tower progress
  STABILIZE = 'STABILIZE'  // Shield for the pod
}

export interface MemoryCard {
  id: string;
  category: CardCategory;
  name: string;
  image: string; 
  description: string;
  isDeleted: boolean;
  effect?: CardEffect;
  power?: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  xmlRule?: string; 
}
