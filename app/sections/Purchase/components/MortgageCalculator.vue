<script setup lang="ts">
import Media from '~/common/components/ui/Media/Media.vue'
import { computed, ref, watch } from 'vue'
import type { InternalApi } from 'nitropack/types'
import Slider from '~/common/components/ui/Slider/Slider.vue'

type Program = InternalApi['/api/home']['get']['banks'][number] & { bankUrl?: string, comment?: string, description?: string }
const props = defineProps<{ banks: Program[], listOnly?: boolean }>()
const price = ref([8220000])
const deposit = ref([4521000])
const term = ref([26])
const amount = computed(() => price.value[0]! - deposit.value[0]!)
const percentage = computed(() => deposit.value[0]! / price.value[0]! * 100)
watch(price, () => {
	if (deposit.value[0]! >= price.value[0]!) deposit.value = [price.value[0]! - 1000]
})

const offers = computed(() => props.banks
	.filter(bank => props.listOnly || (term.value[0]! >= bank.minTerm && term.value[0]! <= bank.maxTerm
		&& percentage.value >= bank.minDeposit && percentage.value <= bank.maxDeposit))
	.map((bank) => {
		const monthly = bank.rate / 1200
		return { ...bank, payment: Math.round(amount.value * monthly / (1 - (1 + monthly) ** (-12 * term.value[0]!))) }
	})
	.sort((a, b) => a.payment - b.payment))
</script>

<template>
	<div class="mortgage">
		<template v-if="!listOnly">
			<div class="mortgage__inputs">
				<div
					role="group"
					aria-label="Стоимость квартиры"
				>
					Стоимость квартиры, ₽
					<Slider
						v-model="price"
						variant="one-point"
						:min="3690000"
						:max="12750000"
						:step="1000"
						additional-text=" ₽"
					/>
				</div>
				<div
					role="group"
					aria-label="Первый взнос"
				>
					Первый взнос, ₽ · {{ Math.round(percentage) }}%
					<Slider
						v-model="deposit"
						variant="one-point"
						:min="369000"
						:max="price[0]! - 1000"
						:step="1000"
						additional-text=" ₽"
					/>
				</div>
				<div
					role="group"
					aria-label="Срок ипотеки"
				>
					Срок ипотеки, лет
					<Slider
						v-model="term"
						variant="one-point"
						:min="1"
						:max="50"
						additional-text=""
					/>
				</div>
			</div>
			<h3
				class="mortgage__title"
				aria-live="polite"
			>
				<template v-if="offers.length">
					{{ offers.length === 1 ? 'Подходит' : 'Подходят' }} {{ offers.length }}
					{{ offers.length === 1 ? 'предложение' : offers.length < 5 ? 'предложения' : 'предложений' }} банков из {{ banks.length }}
				</template>
				<template v-else>
					Нет подходящих предложений
				</template>
			</h3>
			<p class="mortgage__amount">
				Сумма ипотеки <strong>{{ amount.toLocaleString('ru-RU') }} ₽</strong>
			</p>
			<p v-if="!offers.length">
				Попробуйте изменить условия поиска
			</p>
		</template>
		<div
			v-if="offers.length"
			class="mortgage__row mortgage__row--head"
		>
			<span>Банк</span>
			<span>{{ listOnly ? 'Программа' : 'Ежемесячный платеж' }}</span>
			<span>Ставка</span>
			<span>Первый взнос</span>
			<span>Срок ипотеки</span>
		</div>
		<div
			v-for="bank in offers"
			:key="bank.name + bank.program + bank.rate"
			class="mortgage__row"
		>
			<Media
				class="mortgage__logo"
				:src="bank.logo"
				:alt="bank.name"
			/>
			<div>
				<a
					v-if="bank.bankUrl"
					:href="bank.bankUrl"
					target="_blank"
					rel="noopener noreferrer"
				>{{ bank.name }}</a>
				<span v-else>{{ bank.name }}</span>
				<strong
					v-if="!listOnly"
					class="mortgage__value"
				>{{ bank.payment.toLocaleString('ru-RU') }} ₽/мес.</strong>
			</div>
			<div>Ставка<strong class="mortgage__value">от {{ bank.rate.toFixed(2).replace('.', ',') }}%</strong></div>
			<div>Первый взнос<strong class="mortgage__value">от {{ bank.minDeposit.toFixed(2).replace('.', ',') }}%</strong></div>
			<div>Срок<strong class="mortgage__value">до {{ bank.maxTerm }} лет</strong></div>
			<p
				v-if="bank.program || bank.comment || bank.description"
				class="mortgage__program"
			>
				{{ [bank.program, bank.comment, bank.description].filter(Boolean).join(' · ') }}
			</p>
		</div>
	</div>
</template>

<style scoped lang="scss">
.mortgage { margin: 3vw 0; color: #555955; }
.mortgage__inputs {
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 32px;
	background: #e1e6ef;
	padding: clamp(20px, 2.8vw, 56px);
	border-radius: 8px;
	@media (max-width: $md) { grid-template-columns: 1fr; }
}
.mortgage__title { font-size: clamp(22px, 1.56vw, 52px); color: #20251e; font-weight: 700; margin: 3.8vw 0 1.2vw; }
.mortgage__amount { font-size: clamp(18px, 1.22vw, 40px); margin-bottom: 2.8vw; }
.mortgage__row {
	display: grid;
	grid-template-columns: 10.4fr 35.6fr repeat(3, 18.5fr);
	padding: 2.35% 3.55%;
	margin-top: clamp(14px, 1.1vw, 36px);
	border: 1px solid #e4e5e4;
	border-radius: clamp(8px, .56vw, 18px);
	font-size: clamp(14px, 1vw, 32px);
	line-height: 1.5;
	@media (max-width: $sm) { grid-template-columns: repeat(2, 1fr); gap: 16px; padding: 18px; }
}
.mortgage__row--head {
	padding-block: .65%;
	color: #393c36;
	@media (max-width: $sm) { display: none; }
}
.mortgage__logo { width: clamp(44px, 3.3vw, 108px); aspect-ratio: 1; object-fit: contain; }
.mortgage__value { display: block; color: #151812; font-size: clamp(16px, 1.22vw, 40px); }
.mortgage__program {
	grid-column: 2 / -1;
	margin-top: 2vw;
	@media (max-width: $sm) { grid-column: 1 / -1; }
}
</style>
