'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useWickUILib } from '@/components/ui/useWickUILib';
import { WarningNotice } from '@/components/ui/WarningNotice';
import { SpotlightCriteriaModal } from '@/components/surveys/SpotlightCriteriaModal';
import { SurveySettingsRichText } from '@/components/surveys/SurveySettingsRichText';
import { usePersistedState } from '@/hooks/usePersistedState';
import {
  buildRewardCharge,
  createRewardTicketId,
  formatRewardOrderWhen,
  formatUsd,
  inventoryEntryFromOrder,
  isRewardCardOrder,
  isRewardInventoryEntry,
  parseGiftCardAmount,
  parseGiftCardCount,
  rewardInventoryBalances,
  rewardInventoryStorageKey,
  SAMPLE_REDEEMED_GIFT_CARD_LOG,
  rewardOrderStorageKey,
  type RewardCardOrder,
  type RewardInventoryBalance,
  type RewardInventoryEntry,
} from '@/data/mock-reward-orders';
import {
  AUTOMATIC_REDIRECT_CRITERIA_SETS_HELP,
  buildSpotlightCompareOptions,
  DEFAULT_AUTOMATIC_REDIRECT_SET_ID,
  DEFAULT_PANEL_REDIRECT_SET_ID,
  DEFAULT_PANEL_REDIRECTS,
  DEFAULT_QUOTA_OVERLIMIT_MESSAGE,
  DEFAULT_TERMINATED_RESPONDENT_MESSAGE,
  DEFAULT_THANK_YOU_MESSAGE,
  DEFAULT_THANK_YOU_MESSAGE_SET_ID,
  FINISH_OPTIONS_HELP,
  FORWARD_TO_FRIEND_DESCRIPTION,
  FORWARD_TO_FRIEND_HELP,
  FINISH_OPTION_TYPE_OPTIONS,
  FINISH_OPTION_TYPE_SELECT_DATA,
  normalizeSurveyFinishOptions,
  PANEL_CRITERIA_SETS_HELP,
  PANEL_INTEGRATION_HELP,
  PANEL_INTEGRATION_LIVE_CHAT_LABEL,
  PANEL_INTEGRATION_SUPPORT_NOTE,
  PANEL_REDIRECT_FIELDS,
  QUOTA_OVERLIMIT_MESSAGE_HELP,
  THANK_YOU_CRITERIA_SETS_HELP,
  AMAZON_GIFT_CARD_DISCLAIMER,
  COUPON_LIST_HINT,
  GIFT_CARD_FULFILLMENT_NOTE,
  GIFT_CARD_VALUE_HINT,
  TANGO_GIFT_CARD_VALUE_HINT,
  REWARD_CATALOG,
  REWARD_PAGE_PREVIEW_HINT,
  REWARD_PUBLIC_CONTACT_HELP,
  REWARD_PUBLIC_CONTACT_TOOLTIP,
  PREPAID_VISA_DISCLAIMER,
  PREPAID_VISA_GIFT_CARD_VALUE_OPTIONS,
  REWARD_QUALIFYING_CRITERIA_OPTIONS,
  STARBUCKS_GIFT_CARD_DISCLAIMER,
  STARBUCKS_GIFT_CARD_VALUE_OPTIONS,
  REVIEW_PRINT_EDIT_RESPONSE_HELP,
  REVIEW_PRINT_LOGIC_WARNING,
  SPOTLIGHT_REPORT_DESCRIPTION,
  SPOTLIGHT_REPORT_HELP,
  surveyFinishOptionsStorageKey,
  TERMINATED_RESPONDENT_MESSAGE_HELP,
  THANK_YOU_MESSAGE_HELP,
  type RewardSelectOption,
  type SpotlightCompareOption,
  type AutomaticRedirectCriteriaSet,
  type PanelIntegrationCriteriaSet,
  type PanelIntegrationRedirects,
  type SurveyFinishOptions,
  type SurveyFinishOptionType,
  type ThankYouCriteriaMessageSet,
} from '@/data/mock-survey-finish-options';
import styles from './SurveyFinishOptionsDashboard.module.css';

type CriteriaModalMode = 'spotlight' | 'thank-you' | 'panel-integration' | 'automatic-redirect' | null;

const WuSelect = dynamic(
  () =>
    import('@npm-questionpro/wick-ui-lib').then((m) => ({
      default: m.WuSelect,
    })),
  { ssr: false }
);
const WuInput = dynamic(
  () =>
    import('@npm-questionpro/wick-ui-lib').then((m) => ({
      default: m.WuInput,
    })),
  { ssr: false }
);
const WuToggle = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuToggle })),
  { ssr: false }
);
const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false }
);
const WuTooltip = dynamic(
  () =>
    import('@npm-questionpro/wick-ui-lib').then((m) => ({
      default: m.WuTooltip,
    })),
  { ssr: false }
);

interface SurveyFinishOptionsDashboardProps {
  surveyId: number;
  embedded?: boolean;
}

const DEFAULT_URL_SCHEME = 'https://';

function refundBlockedReason(
  cardCount: number,
  count: number | null,
  ready: boolean
): string | null {
  if (ready) return null;
  if (count === null) return 'Enter how many unused cards to refund.';
  const onHand = cardCount === 1 ? '1 balance card' : `${cardCount} balance cards`;
  return `You only have ${onHand} on hand.`;
}

function GiftCardOrderPanel({
  surveyId,
  rewardId,
  rewardLabel,
  unitValueRaw,
  countRaw,
  onApproved,
}: {
  surveyId: number;
  rewardId: string;
  rewardLabel: string;
  unitValueRaw: string;
  countRaw: string;
  onApproved: (order: RewardCardOrder) => void;
}) {
  const { showToast } = useWuShowToast();
  const [orderRaw, setOrder] = usePersistedState<RewardCardOrder | null>(
    rewardOrderStorageKey(surveyId),
    null
  );
  const order = isRewardCardOrder(orderRaw) ? orderRaw : null;
  const unitValue = parseGiftCardAmount(unitValueRaw);
  const cardCount = parseGiftCardCount(countRaw);
  const charge =
    unitValue !== null && cardCount !== null ? buildRewardCharge(unitValue, cardCount) : null;
  const [approvalComment, setApprovalComment] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);

  useEffect(() => {
    if (order?.status === 'added') onApproved(order);
  }, [onApproved, order]);

  function placeOrder(): void {
    if (!charge || unitValue === null || cardCount === null) return;
    if (order?.status === 'processing') return;
    const orderedAt = new Date();
    const next: RewardCardOrder = {
      ticketId: createRewardTicketId(),
      rewardId,
      rewardLabel,
      unitValue,
      cardCount,
      subtotal: charge.subtotal,
      fulfilmentFee: charge.fulfilmentFee,
      total: charge.total,
      orderedAt: orderedAt.toISOString(),
      addedAt: '',
      approvalComment: '',
      status: 'processing',
    };
    setOrder(next);
    setApprovalComment('');
    showToast({
      message: `Order placed. Ticket ${next.ticketId} is in process.`,
      variant: 'success',
    });
  }

  function approveOrder(): void {
    if (!order || order.status !== 'processing') return;
    const comment = approvalComment.trim();
    if (!comment) return;
    setOrder({
      ...order,
      status: 'added',
      addedAt: new Date().toISOString(),
      approvalComment: comment,
    });
    setApprovalComment('');
    showToast({
      message: `Ticket ${order.ticketId} approved. Gift cards added.`,
      variant: 'success',
    });
  }

  function cancelOrder(): void {
    if (!order || order.status !== 'processing') return;
    const ticketId = order.ticketId;
    setOrder(null);
    setApprovalComment('');
    showToast({ message: `Ticket ${ticketId} cancelled.`, variant: 'success' });
  }

  if (order?.status === 'processing' && order.rewardId !== rewardId) {
    return (
      <>
        <div className={styles.fulfillmentNote} role="status">
          <span className={`wm-schedule ${styles.fulfillmentNoteIcon}`} aria-hidden />
          <span>
            Ticket {order.ticketId} for {order.rewardLabel} is still in process. Place another
            order after those cards are added.
          </span>
          <button
            type="button"
            className={styles.placeAnother}
            onClick={() => setCancelOpen(true)}
          >
            Cancel order
          </button>
        </div>
        <ConfirmModal
          open={cancelOpen}
          onOpenChange={setCancelOpen}
          title="Cancel order?"
          description={
            `Ticket ${order.ticketId} will be cancelled. You can place a new order after that.`
          }
          confirmLabel="Cancel order"
          variant="critical"
          onConfirm={cancelOrder}
        />
      </>
    );
  }

  if (order && order.rewardId === rewardId) {
    const added = order.status === 'added';
    const addedCopy = `${order.cardCount} cards of ${formatUsd(
      order.unitValue
    )} were added for ${order.rewardLabel}.`;
    const processingCopy =
      `Your ${order.rewardLabel} order is in process. ` +
      'Gift cards are added when an employee approves the order.';
    const cancelDescription =
      `Ticket ${order.ticketId} will be cancelled. You can place a new order after that.`;
    return (
      <>
      <section className={styles.orderCard} aria-live="polite" aria-label="Reward order status">
        <div className={styles.orderStatusHead}>
          <div>
            <p className={styles.ticketLabel}>Ticket ID</p>
            <p className={styles.ticketId}>{order.ticketId}</p>
          </div>
          <span className={added ? styles.statusAdded : styles.statusProcessing}>
            {added ? 'Cards added' : 'In process'}
          </span>
        </div>
        <ol className={styles.orderSteps}>
          <li className={`${styles.orderStep} ${styles.orderStepDone}`}>Order placed</li>
          <li
            className={`${styles.orderStep} ${
              added ? styles.orderStepDone : styles.orderStepCurrent
            }`}
          >
            In process
          </li>
          <li className={`${styles.orderStep} ${added ? styles.orderStepDone : ''}`}>
            Cards added
          </li>
        </ol>
        <p className={styles.orderCopy}>
          {added ? addedCopy : processingCopy}
        </p>
        <dl className={styles.orderLines}>
          <div>
            <dt>Subtotal</dt>
            <dd>{formatUsd(order.subtotal)}</dd>
          </div>
          <div>
            <dt>Fulfilment fee (5%)</dt>
            <dd>{formatUsd(order.fulfilmentFee)}</dd>
          </div>
          <div className={styles.orderTotal}>
            <dt>Total charged</dt>
            <dd>{formatUsd(order.total)}</dd>
          </div>
        </dl>
        {added && order.approvalComment ? (
          <p className={styles.approvalComment}>
            <span>Approval comment</span>
            {order.approvalComment}
          </p>
        ) : null}
        {added ? (
          <button
            type="button"
            className={styles.placeAnother}
            onClick={() => {
              setOrder(null);
              document.getElementById('reward-setup')?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
              });
            }}
          >
            Place another order
          </button>
        ) : (
          <>
          <WuButton type="button" variant="secondary" onClick={() => setCancelOpen(true)}>
            Cancel order
          </WuButton>
          <div className={styles.employeeApproval}>
            <p className={styles.employeeLabel}>Employee only</p>
            <p className={styles.orderCopy}>
              Approve this order to add the gift cards. A comment is required.
            </p>
            <label className={styles.employeeField} htmlFor={`reward-approval-${order.ticketId}`}>
              Approval comment <span className={styles.requiredMark}>*</span>
              <textarea
                id={`reward-approval-${order.ticketId}`}
                className={styles.couponTextarea}
                rows={3}
                required
                aria-required="true"
                value={approvalComment}
                onChange={(event) => setApprovalComment(event.target.value)}
              />
            </label>
            <WuButton type="button" disabled={!approvalComment.trim()} onClick={approveOrder}>
              Approve
            </WuButton>
          </div>
          </>
        )}
      </section>
      {!added ? (
        <ConfirmModal
          open={cancelOpen}
          onOpenChange={setCancelOpen}
          title="Cancel order?"
          description={cancelDescription}
          confirmLabel="Cancel order"
          variant="critical"
          onConfirm={cancelOrder}
        />
      ) : null}
      </>
    );
  }

  return (
    <section className={styles.orderCard} aria-label="Order summary">
      <h3 className={styles.orderTitle}>Order summary</h3>
      <dl className={styles.orderLines}>
        <div>
          <dt>Gift card value</dt>
          <dd>{unitValue === null ? '—' : formatUsd(unitValue)}</dd>
        </div>
        <div>
          <dt>Number of gift cards</dt>
          <dd>{cardCount === null ? '—' : cardCount}</dd>
        </div>
        <div>
          <dt>Subtotal</dt>
          <dd>{charge ? formatUsd(charge.subtotal) : '—'}</dd>
        </div>
        <div>
          <dt>Fulfilment fee (5%)</dt>
          <dd>{charge ? formatUsd(charge.fulfilmentFee) : '—'}</dd>
        </div>
        <div className={styles.orderTotal}>
          <dt>Total</dt>
          <dd>{charge ? formatUsd(charge.total) : '—'}</dd>
        </div>
      </dl>
      <WuButton type="button" disabled={!charge} onClick={placeOrder}>
        Place order
      </WuButton>
      {charge ? null : (
        <p className={styles.fieldHelper}>
          Enter a gift card value and the number of cards to see what will be charged.
        </p>
      )}
    </section>
  );
}

function GiftCardFulfillmentNote() {
  return (
    <p className={styles.fulfillmentNote} role="note">
      <span className={`wm-schedule ${styles.fulfillmentNoteIcon}`} aria-hidden />
      {GIFT_CARD_FULFILLMENT_NOTE}
    </p>
  );
}

function RewardPageFields({
  headline,
  message,
  onHeadlineChange,
  onMessageChange,
  onPreview,
}: {
  headline: string;
  message: string;
  onHeadlineChange: (value: string) => void;
  onMessageChange: (value: string) => void;
  onPreview: () => void;
}) {
  return (
    <>
      <div className={styles.couponRow}>
        <label htmlFor="reward-page-headline" className={styles.couponLabel}>
          Reward Page Headline
        </label>
        <WuInput
          id="reward-page-headline"
          variant="outlined"
          value={headline}
          onChange={(event) => onHeadlineChange(event.target.value)}
        />
      </div>
      <div className={styles.couponRow}>
        <label htmlFor="reward-page-message" className={styles.couponLabel}>
          Reward Page Message
        </label>
        <div>
          <textarea
            id="reward-page-message"
            className={styles.couponTextarea}
            rows={4}
            value={message}
            onChange={(event) => onMessageChange(event.target.value)}
          />
          <p className={styles.fieldHelper}>{REWARD_PAGE_PREVIEW_HINT}</p>
        </div>
      </div>
      <div className={styles.couponRow}>
        <span />
        <div>
          <WuButton type="button" onClick={onPreview}>
            Preview
          </WuButton>
        </div>
      </div>
    </>
  );
}

function PublicContactEmailRow({
  email,
  onChange,
}: {
  email: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className={styles.couponRow}>
      <label htmlFor="reward-public-email" className={styles.couponLabel}>
        Public Contact Email
      </label>
      <div>
        <WuInput
          id="reward-public-email"
          variant="outlined"
          type="email"
          value={email}
          onChange={(event) => onChange(event.target.value)}
        />
        <p className={styles.fieldHelper}>
          {REWARD_PUBLIC_CONTACT_HELP}
          <WuTooltip content={REWARD_PUBLIC_CONTACT_TOOLTIP} position="top">
            <button
              type="button"
              className={styles.helpBtn}
              aria-label={REWARD_PUBLIC_CONTACT_TOOLTIP}
            >
              <span className="wm-help" aria-hidden />
            </button>
          </WuTooltip>
        </p>
      </div>
    </div>
  );
}

function RewardToggleRow({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className={`${styles.couponRow} ${styles.toggleRow}`}>
      <span id={id} className={styles.couponLabel}>
        {label}
      </span>
      <WuToggle checked={checked} onChange={onChange} aria-labelledby={id} />
    </div>
  );
}

function withUrlScheme(value: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  if (DEFAULT_URL_SCHEME.startsWith(value.toLowerCase())) return DEFAULT_URL_SCHEME;
  const brokenScheme = value.match(/^https?:\/?/i);
  const rest = brokenScheme ? value.slice(brokenScheme[0].length) : value;
  return `${DEFAULT_URL_SCHEME}${rest}`;
}

export function SurveyFinishOptionsDashboard({
  surveyId,
  embedded = false,
}: SurveyFinishOptionsDashboardProps) {
  const { showToast } = useWuShowToast();
  const wick = useWickUILib();
  const [criteriaModalMode, setCriteriaModalMode] = useState<CriteriaModalMode>(null);
  const [criteriaPreviewOpen, setCriteriaPreviewOpen] = useState(false);
  const [optionsRaw, setOptions] = usePersistedState<SurveyFinishOptions>(
    surveyFinishOptionsStorageKey(surveyId),
    normalizeSurveyFinishOptions({})
  );
  const options = useMemo(() => normalizeSurveyFinishOptions(optionsRaw), [optionsRaw]);
  const isThankYouPage = options.finishType === 'thank-you-page';
  const isPanelIntegration = options.finishType === 'panel-integration';
  const activeCriteriaSet = useMemo(
    () =>
      options.thankYouCriteriaSets.find(
        (set) => set.id === options.activeThankYouMessageSetId
      ) ?? null,
    [options.activeThankYouMessageSetId, options.thankYouCriteriaSets]
  );
  const editingDefaultMessages =
    !isThankYouPage || options.activeThankYouMessageSetId === DEFAULT_THANK_YOU_MESSAGE_SET_ID;
  const activeThankYouMessage = editingDefaultMessages
    ? options.thankYouMessage
    : (activeCriteriaSet?.thankYouMessage ?? options.thankYouMessage);
  const activeTerminatedMessage = editingDefaultMessages
    ? options.terminatedRespondentMessage
    : (activeCriteriaSet?.terminatedRespondentMessage ?? options.terminatedRespondentMessage);
  const activeQuotaMessage = editingDefaultMessages
    ? options.quotaOverlimitMessage
    : (activeCriteriaSet?.quotaOverlimitMessage ?? options.quotaOverlimitMessage);
  const messageSetOptions = useMemo(
    () => [
      { value: DEFAULT_THANK_YOU_MESSAGE_SET_ID, label: 'Default messages' },
      ...options.thankYouCriteriaSets.map((set) => ({
        value: set.id,
        label: set.name,
      })),
    ],
    [options.thankYouCriteriaSets]
  );
  const selectedMessageSet =
    messageSetOptions.find((option) => option.value === options.activeThankYouMessageSetId) ??
    messageSetOptions[0];
  const activePanelCriteriaSet = useMemo(
    () =>
      options.panelCriteriaSets.find((set) => set.id === options.activePanelRedirectSetId) ?? null,
    [options.activePanelRedirectSetId, options.panelCriteriaSets]
  );
  const editingDefaultPanelRedirects =
    !isPanelIntegration || options.activePanelRedirectSetId === DEFAULT_PANEL_REDIRECT_SET_ID;
  const activePanelRedirects = editingDefaultPanelRedirects
    ? options.panelRedirects
    : (activePanelCriteriaSet?.redirects ?? options.panelRedirects);
  const panelRedirectSetOptions = useMemo(
    () => [
      { value: DEFAULT_PANEL_REDIRECT_SET_ID, label: 'Default redirects' },
      ...options.panelCriteriaSets.map((set) => ({
        value: set.id,
        label: set.name,
      })),
    ],
    [options.panelCriteriaSets]
  );
  const selectedPanelRedirectSet =
    panelRedirectSetOptions.find((option) => option.value === options.activePanelRedirectSetId) ??
    panelRedirectSetOptions[0];
  const isAutomaticRedirect = options.finishType === 'automatic-redirect';
  const activeAutomaticRedirectSet = useMemo(
    () =>
      options.automaticRedirectCriteriaSets.find(
        (set) => set.id === options.activeAutomaticRedirectSetId
      ) ?? null,
    [options.activeAutomaticRedirectSetId, options.automaticRedirectCriteriaSets]
  );
  const editingDefaultAutomaticRedirect =
    !isAutomaticRedirect ||
    options.activeAutomaticRedirectSetId === DEFAULT_AUTOMATIC_REDIRECT_SET_ID;
  const activeAutomaticRedirectAddress = editingDefaultAutomaticRedirect
    ? options.redirectWebsiteAddress
    : (activeAutomaticRedirectSet?.websiteAddress ?? options.redirectWebsiteAddress);
  const automaticRedirectSetOptions = useMemo(
    () => [
      { value: DEFAULT_AUTOMATIC_REDIRECT_SET_ID, label: 'Default redirect' },
      ...options.automaticRedirectCriteriaSets.map((set) => ({
        value: set.id,
        label: set.name,
      })),
    ],
    [options.automaticRedirectCriteriaSets]
  );
  const selectedAutomaticRedirectSet =
    automaticRedirectSetOptions.find(
      (option) => option.value === options.activeAutomaticRedirectSetId
    ) ?? automaticRedirectSetOptions[0];
  const previewCriteriaSet = isPanelIntegration
    ? activePanelCriteriaSet
    : isAutomaticRedirect
      ? activeAutomaticRedirectSet
      : activeCriteriaSet;
  const [inventoryRaw, setInventory] = usePersistedState<RewardInventoryEntry[]>(
    rewardInventoryStorageKey(surveyId),
    []
  );
  const inventory = useMemo(
    () => (Array.isArray(inventoryRaw) ? inventoryRaw.filter(isRewardInventoryEntry) : []),
    [inventoryRaw]
  );
  const balances = useMemo(() => rewardInventoryBalances(inventory), [inventory]);
  const approvals = useMemo(
    () => inventory.filter((entry) => entry.event !== 'refunded'),
    [inventory]
  );
  const [approvalsOpen, setApprovalsOpen] = useState(false);
  const [refundKey, setRefundKey] = useState<string | null>(null);
  const [refundCount, setRefundCount] = useState('1');
  const refundRow =
    balances.find((row) => `${row.rewardId}-${row.unitValue}` === refundKey) ?? null;
  const refundParsed = parseGiftCardCount(refundCount);
  const refundReady =
    refundRow !== null && refundParsed !== null && refundParsed <= refundRow.cardCount;

  function closeRefund(): void {
    setRefundKey(null);
    setRefundCount('1');
  }
  const recordApprovedOrder = useCallback(
    (order: RewardCardOrder) => {
      if (order.status !== 'added' || !order.addedAt) return;
      setInventory((current) => {
        const list = (Array.isArray(current) ? current : []).filter(isRewardInventoryEntry);
        if (list.some((entry) => entry.ticketId === order.ticketId)) {
          return Array.isArray(current) ? current : list;
        }
        return [inventoryEntryFromOrder(order), ...list];
      });
    },
    [setInventory]
  );

  function refundUnusedCards(row: RewardInventoryBalance): void {
    const count = parseGiftCardCount(refundCount);
    if (count === null || count > row.cardCount) return;
    const now = new Date().toISOString();
    const entry: RewardInventoryEntry = {
      ticketId: `RFD-${Date.now()}`,
      rewardId: row.rewardId,
      rewardLabel: row.rewardLabel,
      unitValue: row.unitValue,
      cardCount: count,
      total: Math.round(row.unitValue * count * 100) / 100,
      orderedAt: now,
      addedAt: now,
      approvalComment: '',
      event: 'refunded',
    };
    setInventory((current) => {
      const list = (Array.isArray(current) ? current : []).filter(isRewardInventoryEntry);
      return [entry, ...list];
    });
    closeRefund();
    const unused = count === 1 ? '1 unused card' : `${count} unused cards`;
    showToast({ message: `${unused} refunded.`, variant: 'success' });
  }

  const selectedFinishType =
    FINISH_OPTION_TYPE_OPTIONS.find((option) => option.value === options.finishType) ??
    FINISH_OPTION_TYPE_OPTIONS[0];

  const spotlightCompareOptions = useMemo(
    () => buildSpotlightCompareOptions(options.spotlightCustomCriteria),
    [options.spotlightCustomCriteria]
  );
  const selectedSpotlightCompare =
    spotlightCompareOptions.find((option) => option.value === options.spotlightCompareAgainst) ??
    spotlightCompareOptions[0];
  const selectedRewardCriteria =
    REWARD_QUALIFYING_CRITERIA_OPTIONS.find(
      (option) => option.value === options.rewardQualifyingCriteria
    ) ?? null;
  const selectedReward = REWARD_CATALOG.find((option) => option.value === options.rewardId) ?? null;
  const selectedStarbucksValue =
    STARBUCKS_GIFT_CARD_VALUE_OPTIONS.find(
      (option) => option.value === options.starbucksGiftCardValue
    ) ?? null;
  const selectedPrepaidVisaValue =
    PREPAID_VISA_GIFT_CARD_VALUE_OPTIONS.find(
      (option) => option.value === options.prepaidVisaGiftCardValue
    ) ?? null;

  function patchOptions(partial: Partial<SurveyFinishOptions>): void {
    setOptions((prev) => normalizeSurveyFinishOptions({ ...prev, ...partial }));
  }

  function handlePreview(label: string): void {
    showToast({ message: `${label} preview opened`, variant: 'success' });
  }

  function handleSave(): void {
    showToast({ message: 'Settings saved', variant: 'success' });
  }

  function patchActiveCriteriaSet(
    partial: Partial<
      Pick<
        ThankYouCriteriaMessageSet,
        'thankYouMessage' | 'terminatedRespondentMessage' | 'quotaOverlimitMessage'
      >
    >
  ): void {
    if (!activeCriteriaSet) return;
    patchOptions({
      thankYouCriteriaSets: options.thankYouCriteriaSets.map((set) =>
        set.id === activeCriteriaSet.id ? { ...set, ...partial } : set
      ),
    });
  }

  function removeActiveThankYouCriteriaSet(): void {
    if (!activeCriteriaSet) return;
    const nextSets = options.thankYouCriteriaSets.filter((set) => set.id !== activeCriteriaSet.id);
    patchOptions({
      thankYouCriteriaSets: nextSets,
      activeThankYouMessageSetId: DEFAULT_THANK_YOU_MESSAGE_SET_ID,
    });
    showToast({ message: `Message set "${activeCriteriaSet.name}" removed`, variant: 'success' });
  }

  function patchActivePanelRedirect(
    field: keyof PanelIntegrationRedirects,
    value: string
  ): void {
    if (editingDefaultPanelRedirects || !activePanelCriteriaSet) {
      patchOptions({
        panelRedirects: {
          ...options.panelRedirects,
          [field]: value,
        } satisfies PanelIntegrationRedirects,
      });
      return;
    }
    patchOptions({
      panelCriteriaSets: options.panelCriteriaSets.map((set) =>
        set.id === activePanelCriteriaSet.id
          ? {
              ...set,
              redirects: {
                ...set.redirects,
                [field]: value,
              },
            }
          : set
      ),
    });
  }

  function patchActiveAutomaticRedirect(value: string): void {
    const websiteAddress = withUrlScheme(value);
    if (editingDefaultAutomaticRedirect || !activeAutomaticRedirectSet) {
      patchOptions({ redirectWebsiteAddress: websiteAddress });
      return;
    }
    patchOptions({
      automaticRedirectCriteriaSets: options.automaticRedirectCriteriaSets.map((set) =>
        set.id === activeAutomaticRedirectSet.id ? { ...set, websiteAddress } : set
      ),
    });
  }

  function removeActiveAutomaticRedirectSet(): void {
    if (!activeAutomaticRedirectSet) return;
    patchOptions({
      automaticRedirectCriteriaSets: options.automaticRedirectCriteriaSets.filter(
        (set) => set.id !== activeAutomaticRedirectSet.id
      ),
      activeAutomaticRedirectSetId: DEFAULT_AUTOMATIC_REDIRECT_SET_ID,
    });
    showToast({
      message: `Redirect set "${activeAutomaticRedirectSet.name}" removed`,
      variant: 'success',
    });
  }

  function removeActivePanelCriteriaSet(): void {
    if (!activePanelCriteriaSet) return;
    const nextSets = options.panelCriteriaSets.filter(
      (set) => set.id !== activePanelCriteriaSet.id
    );
    patchOptions({
      panelCriteriaSets: nextSets,
      activePanelRedirectSetId: DEFAULT_PANEL_REDIRECT_SET_ID,
    });
    showToast({
      message: `Redirect set "${activePanelCriteriaSet.name}" removed`,
      variant: 'success',
    });
  }

  function handleCreateCriteria(name: string, summary: string): void {
    if (criteriaModalMode === 'thank-you') {
      const set: ThankYouCriteriaMessageSet = {
        id: `ty-custom-${Date.now()}`,
        name,
        criteriaSummary: summary || name,
        thankYouMessage: DEFAULT_THANK_YOU_MESSAGE,
        terminatedRespondentMessage: DEFAULT_TERMINATED_RESPONDENT_MESSAGE,
        quotaOverlimitMessage: DEFAULT_QUOTA_OVERLIMIT_MESSAGE,
      };
      patchOptions({
        thankYouCriteriaSets: [...options.thankYouCriteriaSets, set],
        activeThankYouMessageSetId: set.id,
      });
      setCriteriaModalMode(null);
      showToast({ message: `Message set "${name}" added`, variant: 'success' });
      return;
    }

    if (criteriaModalMode === 'automatic-redirect') {
      const set: AutomaticRedirectCriteriaSet = {
        id: `redirect-custom-${Date.now()}`,
        name,
        criteriaSummary: summary || name,
        websiteAddress: options.redirectWebsiteAddress,
      };
      patchOptions({
        automaticRedirectCriteriaSets: [...options.automaticRedirectCriteriaSets, set],
        activeAutomaticRedirectSetId: set.id,
      });
      setCriteriaModalMode(null);
      showToast({ message: `Redirect set "${name}" added`, variant: 'success' });
      return;
    }

    if (criteriaModalMode === 'panel-integration') {
      const set: PanelIntegrationCriteriaSet = {
        id: `panel-custom-${Date.now()}`,
        name,
        criteriaSummary: summary || name,
        redirects: { ...DEFAULT_PANEL_REDIRECTS },
      };
      patchOptions({
        panelCriteriaSets: [...options.panelCriteriaSets, set],
        activePanelRedirectSetId: set.id,
      });
      setCriteriaModalMode(null);
      showToast({ message: `Redirect set "${name}" added`, variant: 'success' });
      return;
    }

    const criteria = { id: `spotlight-crit-${Date.now()}`, name };
    patchOptions({
      spotlightCustomCriteria: [...options.spotlightCustomCriteria, criteria],
      spotlightCompareAgainst: criteria.id,
    });
    setCriteriaModalMode(null);
    showToast({ message: `Criteria "${name}" created`, variant: 'success' });
  }

  return (
    <div className={`${styles.workspace} ${embedded ? styles.workspaceEmbedded : ''}`}>
      <div className={styles.panel}>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>Finish Options</h1>
          <WuTooltip content={FINISH_OPTIONS_HELP} position="top">
            <button type="button" className={styles.helpBtn} aria-label={FINISH_OPTIONS_HELP}>
              <span className="wm-help" aria-hidden />
            </button>
          </WuTooltip>
        </div>

        <div className={styles.typeSelect}>
          <WuSelect
            data={FINISH_OPTION_TYPE_SELECT_DATA}
            hasGroup
            maxHeight={360}
            accessorKey={{ value: 'value', label: 'label' }}
            value={selectedFinishType}
            onSelect={(item) => {
              const selected = item as { value: SurveyFinishOptionType } | null;
              if (!selected) return;
              patchOptions({ finishType: selected.value });
            }}
            variant="outlined"
            aria-label="Finish option type"
          />
        </div>

        {options.finishType === 'automatic-redirect' ? (
          <section className={styles.panelRedirects} aria-labelledby="website-address-label">
            <section className={styles.messageSetBar} aria-label="Automatic redirect sets">
              <div className={styles.messageSetHeader}>
                <span className={styles.messageLabel}>Redirect set</span>
                <WuTooltip content={AUTOMATIC_REDIRECT_CRITERIA_SETS_HELP} position="top">
                  <button
                    type="button"
                    className={styles.helpBtn}
                    aria-label={AUTOMATIC_REDIRECT_CRITERIA_SETS_HELP}
                  >
                    <span className="wm-help" aria-hidden />
                  </button>
                </WuTooltip>
              </div>
              <div className={styles.messageSetRow}>
                <div className={styles.messageSetSelectWrap}>
                  <div className={styles.typeSelect}>
                    <WuSelect
                      data={automaticRedirectSetOptions}
                      accessorKey={{ value: 'value', label: 'label' }}
                      value={selectedAutomaticRedirectSet}
                      onSelect={(item) => {
                        const selected = item as { value: string } | null;
                        if (!selected) return;
                        patchOptions({ activeAutomaticRedirectSetId: selected.value });
                      }}
                      variant="outlined"
                      aria-label="Automatic redirect set"
                    />
                  </div>
                  {activeAutomaticRedirectSet ? (
                    <>
                      <button
                        type="button"
                        className={styles.previewBtn}
                        aria-label={`View criteria for ${activeAutomaticRedirectSet.name}`}
                        onClick={() => setCriteriaPreviewOpen(true)}
                      >
                        <span className="wm-visibility" aria-hidden />
                      </button>
                      <button
                        type="button"
                        className={styles.removeSetBtn}
                        onClick={removeActiveAutomaticRedirectSet}
                      >
                        Remove set
                      </button>
                    </>
                  ) : null}
                </div>
                <button
                  type="button"
                  className={styles.createCriteriaBtn}
                  onClick={() => setCriteriaModalMode('automatic-redirect')}
                >
                  <span className="wm-add" aria-hidden />
                  <span className={styles.createCriteriaBtnLabel}>Add criteria-based set</span>
                </button>
              </div>
              {!activeAutomaticRedirectSet ? (
                <p className={styles.optionDescription}>
                  The default website address is used when no criteria-based set matches the
                  respondent.
                </p>
              ) : null}
            </section>
            <label
              id="website-address-label"
              htmlFor="website-address"
              className={styles.messageLabel}
            >
              Website Address
            </label>
            <WuInput
              id="website-address"
              variant="outlined"
              type="url"
              value={withUrlScheme(activeAutomaticRedirectAddress)}
              onChange={(event) => patchActiveAutomaticRedirect(event.target.value)}
            />
          </section>
        ) : options.finishType === 'spotlight-report' ? (
          <section className={styles.messageSection} aria-labelledby="spotlight-compare-label">
            <span id="spotlight-compare-label" className={styles.messageLabel}>
              Compare Results Against
            </span>
            <div className={styles.typeSelect}>
              <WuSelect
                data={spotlightCompareOptions}
                accessorKey={{ value: 'value', label: 'label' }}
                value={selectedSpotlightCompare}
                onSelect={(item) => {
                  const selected = item as SpotlightCompareOption | null;
                  if (!selected) return;
                  patchOptions({ spotlightCompareAgainst: selected.value });
                }}
                variant="outlined"
                aria-labelledby="spotlight-compare-label"
              />
            </div>
            <button
              type="button"
              className={styles.createCriteriaBtn}
              onClick={() => setCriteriaModalMode('spotlight')}
            >
              <span className="wm-add" aria-hidden />
              <span className={styles.createCriteriaBtnLabel}>Create New Criteria</span>
            </button>
            <p className={styles.optionDescription}>
              {SPOTLIGHT_REPORT_DESCRIPTION}
              <WuTooltip content={SPOTLIGHT_REPORT_HELP} position="top">
                <button type="button" className={styles.helpBtn} aria-label={SPOTLIGHT_REPORT_HELP}>
                  <span className="wm-help" aria-hidden />
                </button>
              </WuTooltip>
            </p>
          </section>
        ) : options.finishType === 'rewards' ? (
          <section id="reward-setup" className={styles.rewardsCard} aria-label="Reward setup">
            <div>
              <h2 className={styles.rewardsTitle}>Reward setup</h2>
              <p className={styles.rewardsHint}>
                Choose who qualifies, which reward they receive, and the contact winners can reach.
              </p>
            </div>
            <div className={styles.rewardField}>
              <span id="reward-criteria-label" className={styles.messageLabel}>
                Qualifying Criteria
              </span>
              <div className={`${styles.typeSelect} ${styles.rewardSelect}`}>
                <WuSelect
                  data={REWARD_QUALIFYING_CRITERIA_OPTIONS}
                  accessorKey={{ value: 'value', label: 'label' }}
                  value={selectedRewardCriteria}
                  placeholder="Select..."
                  onSelect={(item) => {
                    const selected = item as RewardSelectOption | null;
                    if (!selected) return;
                    patchOptions({ rewardQualifyingCriteria: selected.value });
                  }}
                  variant="outlined"
                  aria-labelledby="reward-criteria-label"
                />
              </div>
            </div>
            <div className={styles.rewardField}>
              <span id="reward-catalog-label" className={styles.messageLabel}>
                Select a Reward
              </span>
              <div className={`${styles.typeSelect} ${styles.rewardSelect}`}>
                <WuSelect
                  data={REWARD_CATALOG}
                  accessorKey={{ value: 'value', label: 'label' }}
                  value={selectedReward}
                  placeholder="Select..."
                  onSelect={(item) => {
                    const selected = item as RewardSelectOption | null;
                    if (!selected) return;
                    patchOptions({ rewardId: selected.value });
                  }}
                  variant="outlined"
                  aria-labelledby="reward-catalog-label"
                />
              </div>
            </div>
            {options.rewardId === 'coupon' ? (
              <div className={styles.couponForm}>
                <div className={styles.couponRow}>
                  <label htmlFor="coupon-company-name" className={styles.couponLabel}>
                    Coupon Company Name
                  </label>
                  <WuInput
                    id="coupon-company-name"
                    variant="outlined"
                    value={options.couponCompanyName}
                    onChange={(event) => patchOptions({ couponCompanyName: event.target.value })}
                  />
                </div>
                <div className={styles.couponRow}>
                  <label htmlFor="coupon-headline" className={styles.couponLabel}>
                    Coupon Headline
                  </label>
                  <WuInput
                    id="coupon-headline"
                    variant="outlined"
                    value={options.couponHeadline}
                    onChange={(event) => patchOptions({ couponHeadline: event.target.value })}
                  />
                </div>
                <div className={styles.couponRow}>
                  <label htmlFor="coupon-details" className={styles.couponLabel}>
                    Coupon Details
                  </label>
                  <textarea
                    id="coupon-details"
                    className={styles.couponTextarea}
                    rows={4}
                    value={options.couponDetails}
                    onChange={(event) => patchOptions({ couponDetails: event.target.value })}
                  />
                </div>
                <div className={styles.couponRow}>
                  <label htmlFor="coupon-list" className={styles.couponLabel}>
                    Coupon List <span className={styles.requiredMark}>*</span>
                  </label>
                  <div>
                    <textarea
                      id="coupon-list"
                      className={styles.couponTextarea}
                      rows={4}
                      required
                      aria-required="true"
                      value={options.couponList}
                      onChange={(event) => patchOptions({ couponList: event.target.value })}
                    />
                    <p className={styles.fieldHelper}>{COUPON_LIST_HINT}</p>
                  </div>
                </div>
                <RewardPageFields
                  headline={options.rewardPageHeadline}
                  message={options.rewardPageMessage}
                  onHeadlineChange={(rewardPageHeadline) => patchOptions({ rewardPageHeadline })}
                  onMessageChange={(rewardPageMessage) => patchOptions({ rewardPageMessage })}
                  onPreview={() => handlePreview('Reward page')}
                />
                <PublicContactEmailRow
                  email={options.rewardPublicContactEmail}
                  onChange={(rewardPublicContactEmail) =>
                    patchOptions({ rewardPublicContactEmail })
                  }
                />
              </div>
            ) : options.rewardId === 'user-defined' ? (
              <div className={styles.couponForm}>
                <RewardPageFields
                  headline={options.rewardPageHeadline}
                  message={options.rewardPageMessage}
                  onHeadlineChange={(rewardPageHeadline) => patchOptions({ rewardPageHeadline })}
                  onMessageChange={(rewardPageMessage) => patchOptions({ rewardPageMessage })}
                  onPreview={() => handlePreview('Reward page')}
                />
                <PublicContactEmailRow
                  email={options.rewardPublicContactEmail}
                  onChange={(rewardPublicContactEmail) =>
                    patchOptions({ rewardPublicContactEmail })
                  }
                />
              </div>
            ) : options.rewardId === 'amazon' ? (
              <div className={styles.couponForm}>
                <GiftCardFulfillmentNote />
                <div className={styles.couponRow}>
                  <label htmlFor="gift-card-value" className={styles.couponLabel}>
                    Gift Card Value
                  </label>
                  <div>
                    <WuInput
                      id="gift-card-value"
                      variant="outlined"
                      value={options.giftCardValue}
                      onChange={(event) => patchOptions({ giftCardValue: event.target.value })}
                    />
                    <p className={styles.fieldHelper}>{GIFT_CARD_VALUE_HINT}</p>
                  </div>
                </div>
                <div className={styles.couponRow}>
                  <label htmlFor="gift-card-count" className={styles.couponLabel}>
                    Number of Gift Cards
                  </label>
                  <WuInput
                    id="gift-card-count"
                    variant="outlined"
                    value={options.giftCardCount}
                    onChange={(event) => patchOptions({ giftCardCount: event.target.value })}
                  />
                </div>
                <RewardPageFields
                  headline={options.rewardPageHeadline}
                  message={options.rewardPageMessage}
                  onHeadlineChange={(rewardPageHeadline) => patchOptions({ rewardPageHeadline })}
                  onMessageChange={(rewardPageMessage) => patchOptions({ rewardPageMessage })}
                  onPreview={() => handlePreview('Reward page')}
                />
                <div className={styles.couponRow}>
                  <span />
                  <p className={styles.amazonDisclaimer}>{AMAZON_GIFT_CARD_DISCLAIMER}</p>
                </div>
                <PublicContactEmailRow
                  email={options.rewardPublicContactEmail}
                  onChange={(rewardPublicContactEmail) =>
                    patchOptions({ rewardPublicContactEmail })
                  }
                />
                <GiftCardOrderPanel
                  surveyId={surveyId}
                  rewardId="amazon"
                  rewardLabel="Amazon.com Gift Card"
                  unitValueRaw={options.giftCardValue}
                  countRaw={options.giftCardCount}
                  onApproved={recordApprovedOrder}
                />
              </div>
            ) : options.rewardId === 'tango' ? (
              <div className={styles.couponForm}>
                <GiftCardFulfillmentNote />
                <div className={styles.couponRow}>
                  <label htmlFor="tango-gift-card-value" className={styles.couponLabel}>
                    Gift Card Value
                  </label>
                  <div>
                    <WuInput
                      id="tango-gift-card-value"
                      variant="outlined"
                      value={options.giftCardValue}
                      onChange={(event) => patchOptions({ giftCardValue: event.target.value })}
                    />
                    <p className={styles.fieldHelper}>{TANGO_GIFT_CARD_VALUE_HINT}</p>
                  </div>
                </div>
                <div className={styles.couponRow}>
                  <label htmlFor="tango-gift-card-count" className={styles.couponLabel}>
                    Number of Gift Cards
                  </label>
                  <WuInput
                    id="tango-gift-card-count"
                    variant="outlined"
                    value={options.giftCardCount}
                    onChange={(event) => patchOptions({ giftCardCount: event.target.value })}
                  />
                </div>
                <RewardPageFields
                  headline={options.rewardPageHeadline}
                  message={options.rewardPageMessage}
                  onHeadlineChange={(rewardPageHeadline) => patchOptions({ rewardPageHeadline })}
                  onMessageChange={(rewardPageMessage) => patchOptions({ rewardPageMessage })}
                  onPreview={() => handlePreview('Reward page')}
                />
                <PublicContactEmailRow
                  email={options.rewardPublicContactEmail}
                  onChange={(rewardPublicContactEmail) =>
                    patchOptions({ rewardPublicContactEmail })
                  }
                />
                <GiftCardOrderPanel
                  surveyId={surveyId}
                  rewardId="tango"
                  rewardLabel="Tango Gift Card"
                  unitValueRaw={options.giftCardValue}
                  countRaw={options.giftCardCount}
                  onApproved={recordApprovedOrder}
                />
              </div>
            ) : options.rewardId === 'starbucks' ? (
              <div className={styles.couponForm}>
                <GiftCardFulfillmentNote />
                <div className={styles.couponRow}>
                  <span id="starbucks-gift-card-value-label" className={styles.couponLabel}>
                    Gift Card Value
                  </span>
                  <div className={`${styles.typeSelect} ${styles.rewardSelect}`}>
                    <WuSelect
                      data={STARBUCKS_GIFT_CARD_VALUE_OPTIONS}
                      accessorKey={{ value: 'value', label: 'label' }}
                      value={selectedStarbucksValue}
                      placeholder="Select..."
                      onSelect={(item) => {
                        const selected = item as RewardSelectOption | null;
                        if (!selected) return;
                        patchOptions({ starbucksGiftCardValue: selected.value });
                      }}
                      variant="outlined"
                      aria-labelledby="starbucks-gift-card-value-label"
                    />
                  </div>
                </div>
                <div className={styles.couponRow}>
                  <label htmlFor="starbucks-gift-card-count" className={styles.couponLabel}>
                    Number of Gift Cards
                  </label>
                  <WuInput
                    id="starbucks-gift-card-count"
                    variant="outlined"
                    value={options.giftCardCount}
                    onChange={(event) => patchOptions({ giftCardCount: event.target.value })}
                  />
                </div>
                <RewardPageFields
                  headline={options.rewardPageHeadline}
                  message={options.rewardPageMessage}
                  onHeadlineChange={(rewardPageHeadline) => patchOptions({ rewardPageHeadline })}
                  onMessageChange={(rewardPageMessage) => patchOptions({ rewardPageMessage })}
                  onPreview={() => handlePreview('Reward page')}
                />
                <div className={styles.couponRow}>
                  <span />
                  <p className={styles.amazonDisclaimer}>{STARBUCKS_GIFT_CARD_DISCLAIMER}</p>
                </div>
                <RewardToggleRow
                  id="email-rewards-to-respondent"
                  label="Email Rewards to Respondent"
                  checked={options.emailRewardsToRespondent}
                  onChange={(emailRewardsToRespondent) =>
                    patchOptions({ emailRewardsToRespondent })
                  }
                />
                <RewardToggleRow
                  id="display-reward-on-thank-you"
                  label="Display Reward on Thank You Page"
                  checked={options.displayRewardOnThankYouPage}
                  onChange={(displayRewardOnThankYouPage) =>
                    patchOptions({ displayRewardOnThankYouPage })
                  }
                />
                <RewardToggleRow
                  id="email-admin-on-each-reward"
                  label="Email Survey Administrator Each Time Reward is Given"
                  checked={options.emailAdminOnEachReward}
                  onChange={(emailAdminOnEachReward) => patchOptions({ emailAdminOnEachReward })}
                />
                <PublicContactEmailRow
                  email={options.rewardPublicContactEmail}
                  onChange={(rewardPublicContactEmail) =>
                    patchOptions({ rewardPublicContactEmail })
                  }
                />
                <GiftCardOrderPanel
                  surveyId={surveyId}
                  rewardId="starbucks"
                  rewardLabel="Starbucks Gift Card"
                  unitValueRaw={options.starbucksGiftCardValue}
                  countRaw={options.giftCardCount}
                  onApproved={recordApprovedOrder}
                />
              </div>
            ) : options.rewardId === 'prepaid-visa' ? (
              <div className={styles.couponForm}>
                <GiftCardFulfillmentNote />
                <div className={styles.couponRow}>
                  <span id="prepaid-visa-gift-card-value-label" className={styles.couponLabel}>
                    Gift Card Value
                  </span>
                  <div className={`${styles.typeSelect} ${styles.rewardSelect}`}>
                    <WuSelect
                      data={PREPAID_VISA_GIFT_CARD_VALUE_OPTIONS}
                      accessorKey={{ value: 'value', label: 'label' }}
                      value={selectedPrepaidVisaValue}
                      placeholder="Select..."
                      onSelect={(item) => {
                        const selected = item as RewardSelectOption | null;
                        if (!selected) return;
                        patchOptions({ prepaidVisaGiftCardValue: selected.value });
                      }}
                      variant="outlined"
                      aria-labelledby="prepaid-visa-gift-card-value-label"
                    />
                  </div>
                </div>
                <div className={styles.couponRow}>
                  <label htmlFor="prepaid-visa-gift-card-count" className={styles.couponLabel}>
                    Number of Gift Cards
                  </label>
                  <WuInput
                    id="prepaid-visa-gift-card-count"
                    variant="outlined"
                    value={options.giftCardCount}
                    onChange={(event) => patchOptions({ giftCardCount: event.target.value })}
                  />
                </div>
                <RewardPageFields
                  headline={options.rewardPageHeadline}
                  message={options.rewardPageMessage}
                  onHeadlineChange={(rewardPageHeadline) => patchOptions({ rewardPageHeadline })}
                  onMessageChange={(rewardPageMessage) => patchOptions({ rewardPageMessage })}
                  onPreview={() => handlePreview('Reward page')}
                />
                <div className={styles.couponRow}>
                  <span />
                  <p className={styles.amazonDisclaimer}>{PREPAID_VISA_DISCLAIMER}</p>
                </div>
                <PublicContactEmailRow
                  email={options.rewardPublicContactEmail}
                  onChange={(rewardPublicContactEmail) =>
                    patchOptions({ rewardPublicContactEmail })
                  }
                />
                <GiftCardOrderPanel
                  surveyId={surveyId}
                  rewardId="prepaid-visa"
                  rewardLabel="Prepaid Visa Reward"
                  unitValueRaw={options.prepaidVisaGiftCardValue}
                  countRaw={options.giftCardCount}
                  onApproved={recordApprovedOrder}
                />
              </div>
            ) : (
            <div className={styles.rewardField}>
              <label htmlFor="reward-public-email" className={styles.messageLabel}>
                Public Contact Email
              </label>
              <WuInput
                id="reward-public-email"
                variant="outlined"
                type="email"
                value={options.rewardPublicContactEmail}
                onChange={(event) => patchOptions({ rewardPublicContactEmail: event.target.value })}
              />
              <p className={styles.fieldHelper}>
                {REWARD_PUBLIC_CONTACT_HELP}
                <WuTooltip content={REWARD_PUBLIC_CONTACT_TOOLTIP} position="top">
                  <button
                    type="button"
                    className={styles.helpBtn}
                    aria-label={REWARD_PUBLIC_CONTACT_TOOLTIP}
                  >
                    <span className="wm-help" aria-hidden />
                  </button>
                </WuTooltip>
              </p>
            </div>
            )}
          </section>
        ) : options.finishType === 'forward-to-friend' ? (
          <p className={styles.optionDescription}>
            {FORWARD_TO_FRIEND_DESCRIPTION}
            <WuTooltip content={FORWARD_TO_FRIEND_HELP} position="top">
              <button type="button" className={styles.helpBtn} aria-label={FORWARD_TO_FRIEND_HELP}>
                <span className="wm-help" aria-hidden />
              </button>
            </WuTooltip>
          </p>
        ) : isPanelIntegration ? (
          <section className={styles.panelRedirects} aria-labelledby="panel-redirects-title">
            <div className={styles.panelRedirectsHeader}>
              <h2 id="panel-redirects-title" className={styles.panelRedirectsTitle}>
                Custom Panel Redirects
              </h2>
              <WuTooltip content={PANEL_INTEGRATION_HELP} position="top">
                <button
                  type="button"
                  className={styles.helpBtn}
                  aria-label={PANEL_INTEGRATION_HELP}
                >
                  <span className="wm-help" aria-hidden />
                </button>
              </WuTooltip>
            </div>
            <p className={styles.panelSupportNote}>
              {PANEL_INTEGRATION_SUPPORT_NOTE}{' '}
              <button
                type="button"
                className={styles.liveChatLink}
                onClick={() =>
                  showToast({ message: 'Opening live chat with support', variant: 'info' })
                }
              >
                {PANEL_INTEGRATION_LIVE_CHAT_LABEL}
              </button>
            </p>
            <section className={styles.messageSetBar} aria-label="Panel redirect sets">
              <div className={styles.messageSetHeader}>
                <span className={styles.messageLabel}>Redirect set</span>
                <WuTooltip content={PANEL_CRITERIA_SETS_HELP} position="top">
                  <button
                    type="button"
                    className={styles.helpBtn}
                    aria-label={PANEL_CRITERIA_SETS_HELP}
                  >
                    <span className="wm-help" aria-hidden />
                  </button>
                </WuTooltip>
              </div>
              <div className={styles.messageSetRow}>
                <div className={styles.messageSetSelectWrap}>
                  <div className={styles.typeSelect}>
                    <WuSelect
                      data={panelRedirectSetOptions}
                      accessorKey={{ value: 'value', label: 'label' }}
                      value={selectedPanelRedirectSet}
                      onSelect={(item) => {
                        const selected = item as { value: string } | null;
                        if (!selected) return;
                        patchOptions({ activePanelRedirectSetId: selected.value });
                      }}
                      variant="outlined"
                      aria-label="Panel redirect set"
                    />
                  </div>
                  {activePanelCriteriaSet ? (
                    <>
                      <button
                        type="button"
                        className={styles.previewBtn}
                        aria-label={`View criteria for ${activePanelCriteriaSet.name}`}
                        onClick={() => setCriteriaPreviewOpen(true)}
                      >
                        <span className="wm-visibility" aria-hidden />
                      </button>
                      <button
                        type="button"
                        className={styles.removeSetBtn}
                        onClick={removeActivePanelCriteriaSet}
                      >
                        Remove set
                      </button>
                    </>
                  ) : null}
                </div>
                <button
                  type="button"
                  className={styles.createCriteriaBtn}
                  onClick={() => setCriteriaModalMode('panel-integration')}
                >
                  <span className="wm-add" aria-hidden />
                  <span className={styles.createCriteriaBtnLabel}>Add criteria-based set</span>
                </button>
              </div>
              {!activePanelCriteriaSet ? (
                <p className={styles.optionDescription}>
                  Default redirects are used when no criteria-based set matches the respondent.
                </p>
              ) : null}
            </section>
            <div className={styles.panelRedirectFields}>
              {PANEL_REDIRECT_FIELDS.map((field) => {
                const inputId = `panel-redirect-${field.key}`;
                return (
                  <label key={field.key} className={styles.panelRedirectField} htmlFor={inputId}>
                    <span className={styles.messageLabel}>{field.label}</span>
                    <WuInput
                      id={inputId}
                      variant="outlined"
                      value={activePanelRedirects[field.key]}
                      onChange={(event) =>
                        patchActivePanelRedirect(field.key, event.target.value)
                      }
                    />
                  </label>
                );
              })}
            </div>
          </section>
        ) : (
          <>
            {options.finishType === 'review-print' ? (
              <div className={styles.reviewPrintRow}>
                <div className={styles.editResponseToggle}>
                  <WuToggle
                    Label="Edit Response"
                    labelPosition="left"
                    checked={options.reviewPrintEditResponse}
                    onChange={(checked) => patchOptions({ reviewPrintEditResponse: checked })}
                  />
                  <WuTooltip content={REVIEW_PRINT_EDIT_RESPONSE_HELP} position="top">
                    <button
                      type="button"
                      className={styles.helpBtn}
                      aria-label={REVIEW_PRINT_EDIT_RESPONSE_HELP}
                    >
                      <span className="wm-help" aria-hidden />
                    </button>
                  </WuTooltip>
                </div>
                <WarningNotice
                  className={styles.logicWarning}
                  Icon={<span className="wm-warning" aria-hidden />}
                >
                  {REVIEW_PRINT_LOGIC_WARNING}
                </WarningNotice>
              </div>
            ) : null}
            {isThankYouPage ? (
              <section className={styles.messageSetBar} aria-label="Thank you message sets">
                <div className={styles.messageSetHeader}>
                  <span className={styles.messageLabel}>Message set</span>
                  <WuTooltip content={THANK_YOU_CRITERIA_SETS_HELP} position="top">
                    <button
                      type="button"
                      className={styles.helpBtn}
                      aria-label={THANK_YOU_CRITERIA_SETS_HELP}
                    >
                      <span className="wm-help" aria-hidden />
                    </button>
                  </WuTooltip>
                </div>
                <div className={styles.messageSetRow}>
                  <div className={styles.messageSetSelectWrap}>
                    <div className={styles.typeSelect}>
                      <WuSelect
                        data={messageSetOptions}
                        accessorKey={{ value: 'value', label: 'label' }}
                        value={selectedMessageSet}
                        onSelect={(item) => {
                          const selected = item as { value: string } | null;
                          if (!selected) return;
                          patchOptions({ activeThankYouMessageSetId: selected.value });
                        }}
                        variant="outlined"
                        aria-label="Thank you message set"
                      />
                    </div>
                    {activeCriteriaSet ? (
                      <>
                        <button
                          type="button"
                          className={styles.previewBtn}
                          aria-label={`View criteria for ${activeCriteriaSet.name}`}
                          onClick={() => setCriteriaPreviewOpen(true)}
                        >
                          <span className="wm-visibility" aria-hidden />
                        </button>
                        <button
                          type="button"
                          className={styles.removeSetBtn}
                          onClick={removeActiveThankYouCriteriaSet}
                        >
                          Remove set
                        </button>
                      </>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    className={styles.createCriteriaBtn}
                    onClick={() => setCriteriaModalMode('thank-you')}
                  >
                    <span className="wm-add" aria-hidden />
                    <span className={styles.createCriteriaBtnLabel}>Add criteria-based set</span>
                  </button>
                </div>
                {!activeCriteriaSet ? (
                  <p className={styles.optionDescription}>
                    Default messages are shown when no criteria-based set matches the respondent.
                  </p>
                ) : null}
              </section>
            ) : null}
            <section className={styles.messageSection} aria-labelledby="thank-you-message-label">
              <div className={styles.messageHeader}>
                <span id="thank-you-message-label" className={styles.messageLabel}>
                  Thank you message
                </span>
                <WuTooltip content={THANK_YOU_MESSAGE_HELP} position="top">
                  <button
                    type="button"
                    className={styles.helpBtn}
                    aria-label={THANK_YOU_MESSAGE_HELP}
                  >
                    <span className="wm-help" aria-hidden />
                  </button>
                </WuTooltip>
                <span className={styles.messageHeaderSpacer} aria-hidden />
                <button
                  type="button"
                  className={styles.previewBtn}
                  aria-label="Preview thank you message"
                  onClick={() => handlePreview('Thank you message')}
                >
                  <span className="wm-visibility" aria-hidden />
                </button>
              </div>
              <div className={styles.messageEditor}>
                <SurveySettingsRichText
                  value={activeThankYouMessage}
                  onChange={(thankYouMessage) =>
                    editingDefaultMessages
                      ? patchOptions({ thankYouMessage })
                      : patchActiveCriteriaSet({ thankYouMessage })
                  }
                  ariaLabel="Thank you message"
                  toolbarPosition="bottom"
                />
              </div>
            </section>
          </>
        )}

        {!isPanelIntegration ? (
          <>
            <section
              className={styles.messageSection}
              aria-labelledby="terminated-respondent-message-label"
            >
              <div className={styles.messageHeader}>
                <span id="terminated-respondent-message-label" className={styles.messageLabel}>
                  Terminated respondent message
                </span>
                <WuTooltip content={TERMINATED_RESPONDENT_MESSAGE_HELP} position="top">
                  <button
                    type="button"
                    className={styles.helpBtn}
                    aria-label={TERMINATED_RESPONDENT_MESSAGE_HELP}
                  >
                    <span className="wm-help" aria-hidden />
                  </button>
                </WuTooltip>
                <span className={styles.messageHeaderSpacer} aria-hidden />
                <button
                  type="button"
                  className={styles.previewBtn}
                  aria-label="Preview terminated respondent message"
                  onClick={() => handlePreview('Terminated respondent message')}
                >
                  <span className="wm-visibility" aria-hidden />
                </button>
              </div>
              <div className={styles.messageEditor}>
                <SurveySettingsRichText
                  value={activeTerminatedMessage}
                  onChange={(terminatedRespondentMessage) =>
                    isThankYouPage && !editingDefaultMessages
                      ? patchActiveCriteriaSet({ terminatedRespondentMessage })
                      : patchOptions({ terminatedRespondentMessage })
                  }
                  ariaLabel="Terminated respondent message"
                  toolbarPosition="bottom"
                />
              </div>
            </section>

            <section
              className={styles.messageSection}
              aria-labelledby="quota-overlimit-message-label"
            >
              <div className={styles.messageHeader}>
                <span id="quota-overlimit-message-label" className={styles.messageLabel}>
                  Quota overlimit message
                </span>
                <WuTooltip content={QUOTA_OVERLIMIT_MESSAGE_HELP} position="top">
                  <button
                    type="button"
                    className={styles.helpBtn}
                    aria-label={QUOTA_OVERLIMIT_MESSAGE_HELP}
                  >
                    <span className="wm-help" aria-hidden />
                  </button>
                </WuTooltip>
                <span className={styles.messageHeaderSpacer} aria-hidden />
                <button
                  type="button"
                  className={styles.previewBtn}
                  aria-label="Preview quota overlimit message"
                  onClick={() => handlePreview('Quota overlimit message')}
                >
                  <span className="wm-visibility" aria-hidden />
                </button>
              </div>
              <div className={styles.messageEditor}>
                <SurveySettingsRichText
                  value={activeQuotaMessage}
                  onChange={(quotaOverlimitMessage) =>
                    isThankYouPage && !editingDefaultMessages
                      ? patchActiveCriteriaSet({ quotaOverlimitMessage })
                      : patchOptions({ quotaOverlimitMessage })
                  }
                  ariaLabel="Quota overlimit message"
                  toolbarPosition="bottom"
                />
              </div>
            </section>
          </>
        ) : null}

        <div className={styles.saveActions}>
          <WuButton type="button" onClick={handleSave}>
            Save Changes
          </WuButton>
        </div>
        {options.finishType === 'rewards' ? (
        <section className={styles.inventory} aria-label="Reward inventory">
            {balances.length > 0 ? (
              <>
            <h2 className={styles.orderTitle}>Reward inventory balance</h2>
            <table className={`${styles.inventoryTable} ${styles.balanceTable}`}>
              <colgroup>
                <col className={styles.rewardCol} />
                <col className={styles.valueCol} />
                <col className={styles.cardsCol} />
                <col />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Reward</th>
                  <th scope="col">Card value</th>
                  <th scope="col">Balance cards</th>
                  <th scope="col">
                    <span className={styles.balanceHead}>
                      <span>Balance</span>
                      <span className={styles.refundSizer} aria-hidden="true">
                        Refund
                      </span>
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {balances.map((row) => {
                  const key = `${row.rewardId}-${row.unitValue}`;
                  return (
                    <tr key={key}>
                      <td>{row.rewardLabel}</td>
                      <td>{formatUsd(row.unitValue)}</td>
                      <td>{row.cardCount}</td>
                      <td>
                        <div className={styles.balanceCell}>
                          <span className={styles.balanceAmount}>{formatUsd(row.amount)}</span>
                          <div className={styles.refundSlot}>
                            <span className={styles.refundSizer} aria-hidden="true">
                              Refund
                            </span>
                            <button
                              type="button"
                              className={styles.placeAnother}
                              onClick={() => {
                                setRefundKey(key);
                                setRefundCount('1');
                              }}
                            >
                              Refund
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {refundRow && wick ? (
              <wick.WuModal
                open
                size="sm"
                onOpenChange={(open: boolean) => {
                  if (!open) closeRefund();
                }}
              >
                <wick.WuModalHeader>Refund unused cards</wick.WuModalHeader>
                <wick.WuModalContent>
                  <div className={styles.refundDialog}>
                    <p className={styles.refundDialogCopy}>
                      {refundRow.rewardLabel}, {formatUsd(refundRow.unitValue)}.
                      {' '}
                      {refundRow.cardCount} balance cards on hand.
                    </p>
                    <label className={styles.refundDialogField} htmlFor="refund-unused-cards">
                      Unused cards
                      <input
                        id="refund-unused-cards"
                        className={styles.refundCount}
                        type="number"
                        min={1}
                        max={refundRow.cardCount}
                        value={refundCount}
                        onChange={(event) => setRefundCount(event.target.value)}
                      />
                    </label>
                  </div>
                </wick.WuModalContent>
                <wick.WuModalFooter>
                  <wick.WuModalClose variant="secondary">Cancel</wick.WuModalClose>
                  {refundReady ? (
                    <wick.WuButton onClick={() => refundUnusedCards(refundRow)}>
                      Refund
                    </wick.WuButton>
                  ) : (
                    <WuTooltip
                      content={refundBlockedReason(
                        refundRow.cardCount,
                        refundParsed,
                        refundReady
                      )}
                      position="top"
                    >
                      <span className={styles.refundBlocked}>
                        <wick.WuButton disabled>Refund</wick.WuButton>
                      </span>
                    </WuTooltip>
                  )}
                </wick.WuModalFooter>
              </wick.WuModal>
            ) : null}
              </>
            ) : null}
            <h2 className={styles.orderTitle}>Logs</h2>
            <table className={`${styles.inventoryTable} ${styles.logTable}`}>
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Event</th>
                  <th scope="col">Detail</th>
                </tr>
              </thead>
              <tbody>
                {inventory.map((entry) => {
                  const refunded = entry.event === 'refunded';
                  const unused =
                    entry.cardCount === 1 ? '1 unused card' : `${entry.cardCount} unused cards`;
                  const value = formatUsd(entry.unitValue);
                  const detail = refunded
                    ? `${unused} of ${value} for ${entry.rewardLabel} refunded.`
                    : `${entry.cardCount} cards of ${value} for ${entry.rewardLabel}. ${
                        entry.approvalComment
                      }`;
                  return (
                  <tr key={entry.ticketId}>
                    <td>{formatRewardOrderWhen(entry.addedAt)}</td>
                    <td>{refunded ? 'Gift card refunded' : 'Cards added'}</td>
                    <td>{detail}</td>
                  </tr>
                  );
                })}
                <tr key={`sample-${SAMPLE_REDEEMED_GIFT_CARD_LOG.ticketId}`}>
                  <td>{formatRewardOrderWhen(SAMPLE_REDEEMED_GIFT_CARD_LOG.when)}</td>
                  <td>{SAMPLE_REDEEMED_GIFT_CARD_LOG.event}</td>
                  <td>{SAMPLE_REDEEMED_GIFT_CARD_LOG.detail}</td>
                </tr>
              </tbody>
            </table>
            <div className={styles.employeeApproval}>
              <p className={styles.orderCopy}>
                See every gift card approval and the comment left with it.
              </p>
              <WuButton type="button" variant="secondary" onClick={() => setApprovalsOpen(true)}>
                View approvals
              </WuButton>
            </div>
            {approvalsOpen && wick ? (
              <wick.WuModal
                open
                size="lg"
                onOpenChange={(open: boolean) => {
                  if (!open) setApprovalsOpen(false);
                }}
              >
                <wick.WuModalHeader>Approvals</wick.WuModalHeader>
                <wick.WuModalContent>
                  {approvals.length === 0 ? (
                    <p className={styles.refundDialogCopy}>No approvals yet.</p>
                  ) : (
                    <table className={`${styles.inventoryTable} ${styles.approvalTable}`}>
                      <thead>
                        <tr>
                          <th scope="col">When</th>
                          <th scope="col">Ticket</th>
                          <th scope="col">Reward</th>
                          <th scope="col">Cards</th>
                          <th scope="col">Comment</th>
                        </tr>
                      </thead>
                      <tbody>
                        {approvals.map((entry) => (
                          <tr key={entry.ticketId}>
                            <td>{formatRewardOrderWhen(entry.addedAt)}</td>
                            <td>{entry.ticketId}</td>
                            <td>
                              {entry.rewardLabel} · {formatUsd(entry.unitValue)}
                            </td>
                            <td>{entry.cardCount}</td>
                            <td>{entry.approvalComment}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </wick.WuModalContent>
                <wick.WuModalFooter>
                  <wick.WuModalClose variant="secondary">Close</wick.WuModalClose>
                </wick.WuModalFooter>
              </wick.WuModal>
            ) : null}
        </section>
        ) : null}
      </div>

      {criteriaModalMode ? (
        <SpotlightCriteriaModal
          surveyId={surveyId}
          onOpenChange={(open) => {
            if (!open) setCriteriaModalMode(null);
          }}
          onCreate={handleCreateCriteria}
        />
      ) : null}

      {criteriaPreviewOpen && previewCriteriaSet && wick ? (
        <wick.WuModal
          open
          onOpenChange={(open) => {
            if (!open) setCriteriaPreviewOpen(false);
          }}
          variant="action"
          size="sm"
        >
          <wick.WuModalHeader>{previewCriteriaSet.name}</wick.WuModalHeader>
          <wick.WuModalContent>
            <p className={styles.criteriaPreviewLabel}>Shows when</p>
            <p className={styles.criteriaPreviewSummary}>{previewCriteriaSet.criteriaSummary}</p>
          </wick.WuModalContent>
          <wick.WuModalFooter>
            <wick.WuModalClose variant="secondary">Close</wick.WuModalClose>
          </wick.WuModalFooter>
        </wick.WuModal>
      ) : null}
    </div>
  );
}
