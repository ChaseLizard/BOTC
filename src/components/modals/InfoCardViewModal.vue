<template>
  <Modal
    class="info-card-view"
    v-if="modals.infoCardView && session.isSpectator && infoCards.length"
    @close="toggleModal('infoCardView')"
  >
    <div class="pager" v-if="infoCards.length > 1">
      <font-awesome-icon
        icon="minus-circle"
        :class="{ disabled: current === 0 }"
        @click="current = Math.max(0, current - 1)"
      />
      Card {{ current + 1 }} of {{ infoCards.length }}
      <font-awesome-icon
        icon="plus-circle"
        :class="{ disabled: current === infoCards.length - 1 }"
        @click="current = Math.min(infoCards.length - 1, current + 1)"
      />
    </div>

    <template v-if="card">
      <h3>{{ title }}</h3>

      <!-- Demon info: Minions (no roles) + 3 bluffs -->
      <template v-if="card.type === 'demonInfo'">
        <h4 class="minion">These players are your Minions</h4>
        <ul class="names" v-if="minions.length">
          <li v-for="(minion, index) in minions" :key="index">
            {{ minion.name }}
          </li>
        </ul>
        <p v-else class="empty">You have no Minions.</p>

        <h4>These characters are not in play</h4>
        <ul class="bluffs" v-if="bluffs.length">
          <li v-for="(role, index) in bluffs" :key="index">
            <Token :role="role" />
          </li>
        </ul>
        <p v-else class="empty">No characters were shown.</p>

        <div class="button-group" v-if="bluffs.length">
          <div
            class="button"
            @click="copyBluffs"
            title="Put these characters in your 'Other characters' panel. Remember others may see your screen."
          >
            Show in my "Other characters" panel
          </div>
        </div>
      </template>

      <p v-else class="empty">
        This info card can't be shown by your version of the app. Try
        reloading the page.
      </p>
    </template>

    <p class="private">Only you received this card. Keep it secret!</p>
  </Modal>
</template>

<script>
import { mapMutations, mapState } from "vuex";
import Modal from "./Modal";
import Token from "../Token";
import { infoCardsById } from "../../infoCards";

export default {
  components: { Modal, Token },
  data() {
    return {
      current: 0
    };
  },
  computed: {
    ...mapState(["modals", "session"]),
    infoCards() {
      return this.session.infoCards;
    },
    card() {
      return this.infoCards[this.current];
    },
    title() {
      const type = infoCardsById.get(this.card.type);
      return type ? type.title : "Info from the Storyteller";
    },
    minions() {
      const minions = Array.isArray(this.card.minions) ? this.card.minions : [];
      return minions.filter(minion => minion && minion.name);
    },
    bluffs() {
      const bluffs = Array.isArray(this.card.bluffs) ? this.card.bluffs : [];
      return bluffs
        .map(
          id =>
            this.$store.state.roles.get(id) ||
            this.$store.getters.rolesJSONbyId.get(id)
        )
        .filter(Boolean);
    }
  },
  watch: {
    "modals.infoCardView"(isOpen) {
      // always show the newest card when opened
      if (isOpen) this.current = Math.max(0, this.infoCards.length - 1);
    },
    "infoCards.length"(length) {
      this.current = Math.max(0, length - 1);
    }
  },
  methods: {
    copyBluffs() {
      this.bluffs.forEach((role, index) => {
        this.$store.commit("players/setBluff", { index, role });
      });
    },
    ...mapMutations(["toggleModal"])
  }
};
</script>

<style scoped lang="scss">
@import "../../vars.scss";

.info-card-view {
  text-align: center;
}

h3 {
  margin: 25px 50px 10px;
  color: $demon;
  font-family: PiratesBay, sans-serif;
  letter-spacing: 1px;
  font-size: 200%;
}

h4 {
  margin: 15px 0 8px;
  &.minion {
    color: $minion;
  }
}

ul.names li {
  font-size: 130%;
  padding: 5px 15px;
  margin: 3px;
  border: 1px solid $minion;
  border-radius: 5px;
  background: rgba($minion, 0.2);
}

ul.bluffs li {
  width: 12vh;
  margin: 5px;
}

.empty {
  opacity: 0.8;
}

.pager {
  margin-bottom: 10px;
  svg {
    cursor: pointer;
    margin: 0 5px;
    &.disabled {
      opacity: 0.3;
      cursor: default;
    }
  }
}

.private {
  font-size: 85%;
  opacity: 0.7;
  margin-top: 15px;
}
</style>
