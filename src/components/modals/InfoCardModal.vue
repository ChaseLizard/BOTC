<template>
  <Modal
    class="info-card-compose"
    v-if="modals.infoCard && !session.isSpectator"
    @close="toggleModal('infoCard')"
  >
    <h3>Send an info card</h3>
    <p class="hint">
      Info cards are sent privately to one seated player. Nobody else in the
      session receives them.
    </p>

    <div class="row">
      <label for="info-card-type">Card</label>
      <select id="info-card-type" v-model="cardType">
        <option v-for="card in cardTypes" :key="card.id" :value="card.id">
          {{ card.name }}
        </option>
      </select>
    </div>

    <div class="row">
      <label for="info-card-recipient">Send to</label>
      <select id="info-card-recipient" v-model.number="recipient">
        <option :value="-1" disabled>Choose a player</option>
        <option
          v-for="(player, index) in players"
          :key="index"
          :value="index"
          :disabled="!player.id"
        >
          {{ player.name || "Seat " + (index + 1) }}
          {{ player.role.name ? "(" + player.role.name + ")" : "" }}
          {{ player.id ? "" : "- not seated" }}
        </option>
      </select>
    </div>

    <!-- Demon info: Minions (no roles) + 3 bluffs -->
    <template v-if="cardType === 'demonInfo'">
      <h4>These players are your Minions</h4>
      <ul class="minions">
        <li
          v-for="{ player, index } in minionCandidates"
          :key="index"
          :class="{ selected: minions.includes(index) }"
          @click="toggleMinion(index)"
        >
          <font-awesome-icon
            :icon="['fas', minions.includes(index) ? 'check-square' : 'square']"
          />
          {{ player.name || "Seat " + (index + 1) }}
          <small v-if="player.role.name" :class="player.role.team">
            {{ player.role.name }}
          </small>
        </li>
      </ul>
      <p class="hint">
        Only player names are sent. The Demon does not learn which Minion
        characters they have.
      </p>

      <h4>These characters are not in play</h4>
      <ul class="bluffs" v-if="bluffs.length">
        <li v-for="role in bluffs" :key="role.id">
          <Token :role="role" />
        </li>
      </ul>
      <p class="hint" v-else>
        No bluffs chosen yet. Pick them in the "Demon bluffs" panel of the
        grimoire first.
      </p>
    </template>

    <ul class="warnings" v-if="warnings.length || notes.length">
      <li v-for="(warning, index) in warnings" :key="'w' + index">
        <font-awesome-icon icon="exclamation-triangle" />
        {{ warning }}
      </li>
      <li v-for="(note, index) in notes" :key="'n' + index" class="note">
        <font-awesome-icon icon="question" />
        {{ note }}
      </li>
    </ul>

    <label class="override" v-if="isBelowMinimum">
      <input type="checkbox" v-model="isOverride" />
      I'm the Storyteller and want to send this anyway
    </label>

    <div class="button-group">
      <div
        class="button"
        :class="{ disabled: !canSend }"
        @click="send"
        title="Send this card privately to the selected player"
      >
        <font-awesome-icon icon="hand-point-right" />
        Send to {{ recipientName || "player" }}
      </div>
    </div>
    <p class="sent" v-if="sentMessage">{{ sentMessage }}</p>
  </Modal>
</template>

<script>
import { mapMutations, mapState } from "vuex";
import Modal from "./Modal";
import Token from "../Token";
import infoCards, {
  DEMON_INFO_NOTES,
  MIN_PLAYERS_FOR_EVIL_INFO,
  infoCardsById
} from "../../infoCards";

export default {
  components: { Modal, Token },
  data() {
    return {
      cardTypes: infoCards,
      cardType: infoCards[0].id,
      recipient: -1,
      minions: [],
      isOverride: false,
      sentMessage: ""
    };
  },
  computed: {
    ...mapState(["modals", "session"]),
    ...mapState("players", ["players"]),
    card() {
      return infoCardsById.get(this.cardType);
    },
    recipientPlayer() {
      return this.players[this.recipient];
    },
    recipientName() {
      const player = this.recipientPlayer;
      return player ? player.name || `Seat ${this.recipient + 1}` : "";
    },
    nonTravelerCount() {
      return this.players.filter(({ role }) => role.team !== "traveler")
        .length;
    },
    isBelowMinimum() {
      return (
        this.cardType === "demonInfo" &&
        this.nonTravelerCount < MIN_PLAYERS_FOR_EVIL_INFO
      );
    },
    minionCandidates() {
      return this.players
        .map((player, index) => ({ player, index }))
        .filter(
          ({ player, index }) =>
            index !== this.recipient && player.role.team !== "traveler"
        );
    },
    bluffs() {
      return this.$store.state.players.bluffs.filter(role => role && role.id);
    },
    warnings() {
      const warnings = [];
      if (!this.session.sessionId) {
        warnings.push("Host a live session first, so players can receive it.");
      }
      if (this.recipientPlayer && !this.recipientPlayer.id) {
        warnings.push("This seat has not been claimed by a player.");
      }
      if (this.cardType !== "demonInfo") return warnings;
      if (this.isBelowMinimum) {
        warnings.push(
          `There are only ${this.nonTravelerCount} players (not counting Travellers). ` +
            `With fewer than ${MIN_PLAYERS_FOR_EVIL_INFO} players the Demon does not ` +
            `learn who the Minions are or any bluffs.`
        );
      }
      const recipientRole = this.recipientPlayer && this.recipientPlayer.role;
      if (
        recipientRole &&
        recipientRole.team !== "demon" &&
        recipientRole.id !== "lunatic"
      ) {
        warnings.push(
          `${this.recipientName} is not the Demon${
            recipientRole.name ? " (" + recipientRole.name + ")" : ""
          }.`
        );
      }
      if (this.bluffs.length !== 3) {
        warnings.push(
          `The Demon normally learns exactly 3 bluffs (${this.bluffs.length} chosen).`
        );
      }
      const inPlay = this.players.map(({ role }) => role.id).filter(Boolean);
      this.bluffs.forEach(role => {
        if (inPlay.includes(role.id)) {
          warnings.push(`${role.name} is in play and can't be a bluff.`);
        }
        if (role.team !== "townsfolk" && role.team !== "outsider") {
          warnings.push(
            `${role.name} is not a good character. Bluffs are normally Townsfolk or Outsiders.`
          );
        }
      });
      return warnings;
    },
    notes() {
      if (this.cardType !== "demonInfo") return [];
      const inPlay = this.players.map(({ role }) => role.id);
      return Object.keys(DEMON_INFO_NOTES)
        .filter(id => inPlay.includes(id))
        .map(id => DEMON_INFO_NOTES[id]);
    },
    canSend() {
      return (
        !!this.session.sessionId &&
        !!this.recipientPlayer &&
        !!this.recipientPlayer.id &&
        (!this.isBelowMinimum || this.isOverride)
      );
    }
  },
  watch: {
    "modals.infoCard"(isOpen) {
      if (isOpen) this.reset();
    },
    cardType() {
      this.reset();
    },
    recipient(index) {
      this.minions = this.minions.filter(minion => minion !== index);
    }
  },
  methods: {
    reset() {
      this.sentMessage = "";
      this.isOverride = false;
      const recipient = this.card.defaultRecipient(this.players);
      this.recipient = recipient;
      this.minions = this.players
        .map((player, index) => ({ player, index }))
        .filter(
          ({ player, index }) =>
            index !== recipient && player.role.team === "minion"
        )
        .map(({ index }) => index);
    },
    toggleMinion(index) {
      if (this.minions.includes(index)) {
        this.minions = this.minions.filter(minion => minion !== index);
      } else {
        this.minions = [...this.minions, index].sort((a, b) => a - b);
      }
    },
    buildCard() {
      if (this.cardType === "demonInfo") {
        return {
          type: "demonInfo",
          // names only: the Demon must not learn the Minion characters
          minions: this.minions
            .filter(index => this.players[index])
            .map(index => ({
              index,
              name: this.players[index].name || `Seat ${index + 1}`
            })),
          bluffs: this.bluffs.map(({ id }) => id)
        };
      }
      return { type: this.cardType };
    },
    send() {
      if (!this.canSend) return;
      const card = this.buildCard();
      const { id: playerId } = this.recipientPlayer;
      this.$store.commit("session/sendInfoCard", { playerId, card });
      this.sentMessage = `Sent "${this.card.name}" to ${this.recipientName}.`;
    },
    ...mapMutations(["toggleModal"])
  }
};
</script>

<style scoped lang="scss">
@import "../../vars.scss";

.info-card-compose {
  text-align: left;
}

h3 {
  margin: 0 40px 5px 0;
}

h4 {
  margin: 15px 0 5px;
}

.hint {
  font-size: 85%;
  opacity: 0.8;
  margin: 5px 0;
}

.row {
  display: flex;
  align-items: center;
  margin: 8px 0;
  label {
    width: 80px;
  }
  select {
    flex-grow: 1;
    font-size: 100%;
    padding: 3px;
  }
}

ul.minions {
  justify-content: flex-start;
  li {
    cursor: pointer;
    padding: 5px 10px;
    margin: 3px;
    border: 1px solid #666;
    border-radius: 5px;
    line-height: 120%;
    &.selected {
      border-color: $minion;
      background: rgba($minion, 0.25);
    }
    small {
      opacity: 0.8;
      &.minion {
        color: $minion;
      }
      &.demon {
        color: $demon;
      }
      &.townsfolk {
        color: $townsfolk;
      }
      &.outsider {
        color: $outsider;
      }
    }
  }
}

ul.bluffs li {
  width: 8vh;
  margin: 5px;
}

ul.warnings {
  display: block;
  margin-top: 15px;
  li {
    color: #ffb347;
    margin: 5px 0;
    line-height: 130%;
    &.note {
      color: #ccc;
    }
  }
}

.override {
  display: block;
  margin: 10px 0;
  cursor: pointer;
}

.button-group {
  margin-top: 10px;
}

.button.disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.sent {
  color: #7fff7f;
  text-align: center;
}
</style>
