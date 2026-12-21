export type ServiceId = 'carpet' | 'blanket' | 'car' | 'scooter' | 'motorcycle';

export interface ServiceItem {
  id: ServiceId;
  number: string;
  title: string;
  shortLabel: string;
  description: string;
  highlights: string[];
  unitLabel: string;
  supportsDelivery: boolean;
  ctaLabel: string;
}

const ASSET_BASE = import.meta.env.BASE_URL;

export const SITE_CLOSED = true;

export const BUSINESS = {
  name: 'مغسلة أولاد كتانه',
  manager: 'إدارة / أحمد كتانه',
  phoneRaw: '01284481160',
  phonePrefix: '012',
  phoneRest: '84481160',
  whatsappNumber: '201284481160',
  addressShort: 'خلف 100 شارع مصطفى كامل - بجوار البنك الأهلى - فيلمنج',
  addressFull: 'خلف 100 شارع مصطفى كامل - بجوار البنك الأهلى - فيلمنج، الإسكندرية',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent('100 شارع مصطفى كامل بجوار البنك الأهلي فيلمنج الإسكندرية'),
  cardImage: `${ASSET_BASE}assets/aistudio/________________780cf3cc.jpg`,
  cardImageAlt: 'الكارت الرسمي لمغسلة أولاد كتانه — خلف 100 شارع مصطفى كامل بجوار البنك الأهلى فيلمنج — تليفون 01284481160',
  cardImageFallback: `${ASSET_BASE}assets/aistudio/________________141794c0.jpg`,
};

export const SERVICES: ServiceItem[] = [
  {
    id: 'carpet',
    number: '01',
    title: 'غسيل السجاد',
    shortLabel: 'سجاد',
    description:
      'غسيل عميق بالماكينات الدوّارة لإزالة الأتربة والبقع الصعبة مع الحفاظ على ألوان ونسيج السجاد، يليه شطف وتجفيف متقن وتسليم ملفوف ومرتب.',
    highlights: [
      'ماكينة غسيل دوّارة لجميع أنواع السجاد والموكيت',
      'منظفات آمنة تحافظ على ثبات الألوان ونعومة الوبرة',
      'خدمة استلام وتوصيل سريعة لباب البيت في فيلمنج وما حولها',
    ],
    unitLabel: 'عدد السجاد',
    supportsDelivery: true,
    ctaLabel: 'اطلب غسيل سجاد',
  },
  {
    id: 'blanket',
    number: '02',
    title: 'غسيل البطاطين',
    shortLabel: 'بطاطين',
    description:
      'تنظيف وتعقيم عميق للبطاطين والألحفة بمواد لطيفة على القماش تمنحها نظافة حقيقية ورائحة منعشة، مع تجهيزها في أكياس حفظ نظيفة.',
    highlights: [
      'مناسب للبطاطين الشتوية الثقيلة والألحفة',
      'تعقيم كامل وإزالة الروائح العالقة',
      'متاح الاستلام والتوصيل حتى باب المنزل',
    ],
    unitLabel: 'عدد البطاطين',
    supportsDelivery: true,
    ctaLabel: 'اطلب غسيل بطاطين',
  },
  {
    id: 'car',
    number: '03',
    title: 'غسيل السيارات',
    shortLabel: 'سيارات',
    description:
      'غسيل خارجي بالرغوة الغنية وضغط المياه الآمن لإزالة الأتربة والرواسب مع الاهتمام بالجنوط والكاوتش وتنظيف المقصورة الداخلية بعناية.',
    highlights: [
      'غسيل فوم خارجي وشطف بضغط مياه متوازن',
      'تنظيف الجنوط والعتب والمناطق الدقيقة',
      'عناية داخلية وشفط أتربة وتلميع التابلوه',
    ],
    unitLabel: 'عدد السيارات',
    supportsDelivery: false,
    ctaLabel: 'اطلب غسيل سيارة',
  },
  {
    id: 'scooter',
    number: '04',
    title: 'غسيل الاسكوتر والموتوسيكلات',
    shortLabel: 'اسكوتر وموتوسيكلات',
    description:
      'عناية خاصة بالاسكوتر والموتوسيكلات لغسل الفايبر والموتور والجنوط بدقة عالية مع مراعاة حماية التوصيلات والأجزاء الكهربائية.',
    highlights: [
      'آمن على الأجزاء الكهربائية واللوحة والفيوزات',
      'إزالة زيوت وشحوم الطريق دون خدش الدهان',
      'تلميع الفايبر والكروم لإعادة البريق الأصلي',
    ],
    unitLabel: 'عدد الاسكوتر / الموتوسيكلات',
    supportsDelivery: false,
    ctaLabel: 'اطلب غسيل اسكوتر',
  },
];

export const PROCESS_STEPS = [
  {
    step: '01',
    title: 'اختر الخدمة وتواصل معنا',
    description:
      'حدد احتياجك من السجاد أو البطاطين أو السيارة أو الاسكوتر عبر نموذج الطلب بالأسفل أو باتصال مباشر على 01284481160.',
  },
  {
    step: '02',
    title: 'استلام من المنزل أو تشرفنا بالمغسلة',
    description:
      'نوفر خدمة توصيل لاستلام السجاد والبطاطين من باب بيتك، أو شرفنا مباشرة في مقر المغسلة لغسيل سيارتك أو الاسكوتر.',
  },
  {
    step: '03',
    title: 'تسليم نظيف وفي الموعد',
    description:
      'نعتني بكل قطعة كأنها لبيتنا، ونسلمك طلبك نظيفاً ومعطراً ومرتباً في الموعد المتفق عليه بإدارة أحمد كتانه.',
  },
];

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${BUSINESS.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
