/**
 * Info cards the Storyteller can send privately to a single seated player.
 *
 * Each card type defines:
 * - id: unique key, also sent over the wire as `card.type`
 * - name: label shown to the Storyteller when choosing a card type
 * - title: heading shown to the receiving player
 * - defaultRecipient(players): index of the player the card is usually sent to
 *
 * To add a new card type, add an entry here, a compose section in
 * components/modals/InfoCardModal.vue and a display section in
 * components/modals/InfoCardViewModal.vue.
 */

// BOTC rule: in games with fewer than 7 players (Teensyville),
// the Demon and Minions are not woken to learn about each other.
export const MIN_PLAYERS_FOR_EVIL_INFO = 7;

// characters that change how Demon info is given on the first night
export const DEMON_INFO_NOTES = {
  poppygrower:
    "Poppy Grower is in play: while it is alive, the Demon does not learn who the Minions are.",
  magician:
    "Magician is in play: the Demon thinks the Magician is a Minion, so include the Magician among the Minions.",
  marionette:
    "Marionette is in play: the Demon knows who the Marionette is, so include the Marionette among the Minions.",
  lunatic:
    "Lunatic is in play: the Lunatic gets a fake Demon info card, and the real Demon learns who the Lunatic is.",
  kazali:
    "Kazali is in play: the Kazali chooses which players become Minions, so pick the Minions after that choice.",
  legion:
    "Legion is in play: check which Legion players should be shown, if any.",
  snitch:
    "Snitch is in play: each Minion also learns 3 not-in-play characters (not part of this card)."
};

const infoCards = [
  {
    id: "demonInfo",
    name: "Demon info (Minions & bluffs)",
    title: "You are the Demon",
    defaultRecipient: players =>
      players.findIndex(({ role }) => role && role.team === "demon")
  }
];

export const infoCardsById = new Map(infoCards.map(card => [card.id, card]));

export default infoCards;
