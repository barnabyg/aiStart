/**
 * The cut-scenes. Each is a drawing that depends only on the time since it began, so it can
 * be skipped to its end, frozen for people who prefer less motion, or drawn at any moment.
 */
import type { Cue } from "./milestones.ts";
import type { Scene } from "./props.ts";
import { agents, board, buyout, chips, coding, contract, deal, headquarters, hire, launch, managers, profit, takeoff, waitlist } from "./scenes-company.ts";
import { bankrupt, finished, ousted } from "./scenes-endings.ts";
import { ahead, centre, garage, lost, machines, picture, rack, technique, training, words } from "./scenes-lab.ts";
import { film, voice } from "./scenes-media.ts";

export function sceneFor(cue: Cue): Scene {
  switch (cue.id) {
    case "garage": return garage;
    case "rack": return rack;
    case "training": return training(cue.family, cue.size);
    case "words": return words(cue.score);
    case "picture": return picture(cue.score);
    case "voice": return voice(cue.score);
    case "film": return film(cue.score);
    case "ahead": return ahead(cue.score, cue.rival);
    case "lost": return lost(cue.rent, cue.deal);
    case "technique": return technique(cue.technique);
    case "launch": return launch(cue.product);
    case "coding": return coding(cue.product);
    case "agents": return agents;
    case "takeoff": return takeoff(cue.market);
    case "profit": return profit;
    case "board": return board(cue.amount);
    case "managers": return managers;
    case "hire": return hire(cue.role);
    case "machines": return machines;
    case "centre": return centre;
    case "headquarters": return headquarters;
    case "buyout": return buyout;
    case "chips": return chips;
    case "waitlist": return waitlist;
    case "deal": return deal;
    case "contract": return contract;
    case "finished": return finished(cue.worth);
    case "bankrupt": return bankrupt;
    case "ousted": return ousted;
  }
}
