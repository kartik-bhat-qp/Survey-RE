import type { SurveyQuestion, SurveySection } from '@/data/mock-survey-detail';
import {
  RETRO_LAYOUT_DEFAULTS,
  type SurveyDesignSettings,
} from '@/data/mock-survey-design';

const MATRIX_PATTERN_ROWS = [
  'Price',
  'Quality',
  'Availability',
  'Customer service',
  'Ease of use',
  'Reliability',
  'Value for money',
] as const;

export const OPINIUM_SURVEY_TITLE = 'Opinium';

const CONTACT_CHANNEL_OPTIONS = [
  'Website',
  'Mobile app',
  'Email',
  'Telephone',
  'Live chat',
  'Social media',
  'In person',
  'Post',
  'None of these',
] as const;

const IMAGE_CHOOSER_SAMPLES = [
  {
    label: 'Happiness',
    imageSrc: '/images/image-chooser/happiness.jpg',
    imageAlt: 'Happy family outdoors',
  },
  {
    label: 'Pride',
    imageSrc: '/images/image-chooser/pride.jpg',
    imageAlt: 'Graduation celebration',
  },
  {
    label: 'Surprise',
    imageSrc: '/images/image-chooser/surprise.jpg',
    imageAlt: 'Surprised baby',
  },
  {
    label: 'Comfort',
    imageSrc: '/images/image-chooser/comfort.png',
    imageAlt: 'Feet by the fireplace',
  },
  {
    label: 'Hope',
    imageSrc: '/images/image-chooser/hope.png',
    imageAlt: 'Person with fingers crossed',
  },
  {
    label: 'Independence',
    imageSrc: '/images/image-chooser/independence.png',
    imageAlt: 'Traveler with backpack',
  },
  {
    label: 'Security',
    imageSrc: '/images/image-chooser/security.png',
    imageAlt: 'Newborn holding an adult finger',
  },
] as const;

function contactChannelOptions(
  questionKey: string,
  extras?: { exclusiveNone?: boolean; groupLabels?: boolean }
): SurveyQuestion['options'] {
  return CONTACT_CHANNEL_OPTIONS.map((label, index) => {
    const option: SurveyQuestion['options'][number] = {
      id: `${questionKey}-opt-${index + 1}`,
      label,
    };

    if (extras?.exclusiveNone && label === 'None of these') {
      option.exclusive = true;
    }

    if (extras?.groupLabels) {
      if (index < 4) option.groupLabel = 'Online';
      else if (index < 6) option.groupLabel = 'Direct Contact';
      else option.groupLabel = 'Other channels';
    }

    return option;
  });
}

function imageChooserOptions(
  questionKey: string,
  noneLabel = 'None of these'
): SurveyQuestion['options'] {
  return [
    ...IMAGE_CHOOSER_SAMPLES.map((image, index) => ({
      id: `${questionKey}-img-${index + 1}`,
      label: image.label,
      imageSrc: image.imageSrc,
      imageAlt: image.imageAlt,
    })),
    {
      id: `${questionKey}-none`,
      label: noneLabel,
    },
  ];
}

/** Seeded Opinium demo — 8 questions with editor settings for Vercel / fresh loads. */
export function createOpiniumSurveySections(): SurveySection[] {
  const questions: SurveyQuestion[] = [
    {
      id: 'q-opinium-1',
      code: 'Q1',
      number: 1,
      text: 'Which one of these do you use most often when you need to contact a company?',
      required: true,
      inputKind: 'radio',
      addQuestionTypeId: 'select-one',
      buttonType: 'default',
      options: contactChannelOptions('q-opinium-1'),
    },
    {
      id: 'q-opinium-2',
      code: 'Q2',
      number: 2,
      text: 'Which of these images best represents how you feel?',
      required: true,
      kind: 'image-chooser-select-one',
      addQuestionTypeId: 'image-select-one',
      buttonType: 'default',
      options: imageChooserOptions('q-opinium-2', 'N/A'),
    },
    {
      id: 'q-opinium-3',
      code: 'Q3',
      number: 3,
      text: 'Which one of these did you use most recently?',
      required: true,
      inputKind: 'radio',
      addQuestionTypeId: 'select-one',
      buttonType: 'default',
      options: contactChannelOptions('q-opinium-3', { groupLabels: true }),
    },
    {
      id: 'q-opinium-4',
      code: 'Q4',
      number: 4,
      text:
        'Thinking about the last time you used a product or service, what stood out to you, good or bad?<div><i><font size="2" color="#006faa">Please type your answer in the box below.</font></i></div>',
      required: true,
      addQuestionTypeId: 'comment-box',
      options: [],
    },
    {
      id: 'q-opinium-5',
      code: 'Q5',
      number: 5,
      text: 'Which beverage did you consume last time?',
      required: true,
      inputKind: 'radio',
      addQuestionTypeId: 'dropdown',
      buttonType: 'default',
      options: [
        { id: 'q-opinium-5-opt-1', label: 'Coke' },
        { id: 'q-opinium-5-opt-2', label: 'Pepsi' },
        { id: 'q-opinium-5-opt-3', label: 'Sprite' },
        { id: 'q-opinium-5-opt-4', label: 'Water' },
      ],
    },
    {
      id: 'q-opinium-6',
      code: 'Q6',
      number: 6,
      text: 'Which one of these would you most like to see improved?',
      required: true,
      inputKind: 'radio',
      addQuestionTypeId: 'select-one',
      buttonType: 'padded',
      autoSubmitOnSelection: true,
      options: contactChannelOptions('q-opinium-6'),
    },
    {
      id: 'q-opinium-7',
      code: 'Q7',
      number: 7,
      text: 'Which one of these images best reflects how you feel about the products and services you use day to day?',
      required: true,
      kind: 'image-chooser-select-one',
      addQuestionTypeId: 'image-select-one',
      buttonType: 'padded',
      autoSubmitOnSelection: true,
      options: imageChooserOptions('q-opinium-7'),
    },
    {
      id: 'q-opinium-8',
      code: 'Q8',
      number: 8,
      text: 'Which of these have you used in the last month to contact a company?<div><i><font color="#006eaa">Please select all that apply&nbsp;</font></i></div>',
      required: true,
      inputKind: 'checkbox',
      addQuestionTypeId: 'select-many',
      buttonType: 'default',
      options: contactChannelOptions('q-opinium-8', { exclusiveNone: true }),
    },
    {
      id: 'q-opinium-9',
      code: 'Q9',
      number: 9,
      text: 'How would you rate each of the following?',
      required: true,
      kind: 'multi-point-scales',
      addQuestionTypeId: 'multi-point',
      options: [],
      matrix: {
        leftAnchor: 'Poor',
        rightAnchor: 'Excellent',
        columns: ['1', '2', '3', '4', '5'].map((label, index) => ({
          id: `q-opinium-9-col-${index + 1}`,
          label,
        })),
        rows: MATRIX_PATTERN_ROWS.map((label, index) => ({
          id: `q-opinium-9-row-${index + 1}`,
          label,
        })),
      },
    },
  ];

  return [
    {
      id: 'section-opinium-1',
      title: 'Block 1',
      questions,
    },
  ];
}

/** Design defaults so Opinium theme/layout ship without localStorage. */
export function getOpiniumSurveyDesignSettings(): SurveyDesignSettings {
  return {
    layout: 'retro',
    panelTab: 'themes',
    selectedThemeId: RETRO_LAYOUT_DEFAULTS.selectedThemeId,
    customize: { ...RETRO_LAYOUT_DEFAULTS.customize },
    behavior: { ...RETRO_LAYOUT_DEFAULTS.behavior },
  };
}
