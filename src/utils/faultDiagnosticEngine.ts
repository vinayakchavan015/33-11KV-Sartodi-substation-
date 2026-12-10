import { PortalViewId, SubstationRecord } from '../types/portal';
import {
  diagnoseDailyLossDate,
  scanDailyLossHistory
} from './dailyLossDiagnosticEngine';

export type DiagnosticSeverity = 'critical' | 'warning' | 'info';

export type DiagnosticCategory =
  | 'live'
  | 'transformer'
  | 'feeder_relay'
  | 'vcb_switchgear'
  | 'dc_pt_ct'
  | 'dfccil_loss';

export interface DiagnosticQuickAction {
  label: string;
  query?: string;
  navigateTo?: PortalViewId;
}

export interface DiagnosticResponse {
  id: string;
  title: string;
  subtitle: string;
  severity: DiagnosticSeverity;
  severityLabel: string;
  category: DiagnosticCategory;
  summary: string;
  causes: string[];
  steps: string[];
  safetyNote?: string;
  sartodiContext?: string[];
  followUps: DiagnosticQuickAction[];
}

export interface DiagnosticTopicChip {
  id: string;
  category: DiagnosticCategory;
  label: string;
  query: string;
}

interface KnowledgeEntry {
  id: string;
  category: DiagnosticCategory;
  title: string;
  subtitle: string;
  severity: DiagnosticSeverity;
  severityLabel: string;
  keywords: string[];
  summary: string;
  causes: string[];
  steps: string[];
  safetyNote?: string;
  sartodiNotes?: (sub: SubstationRecord) => string[];
  followUps: DiagnosticQuickAction[];
}

export const DIAGNOSTIC_CATEGORIES: { id: DiagnosticCategory; label: string }[] = [
  { id: 'live', label: 'लाइव्ह स्कॅन' },
  { id: 'transformer', label: 'ट्रान्सफॉर्मर' },
  { id: 'feeder_relay', label: 'फीडर व रिले' },
  { id: 'vcb_switchgear', label: 'VCB / स्विचगियर' },
  { id: 'dc_pt_ct', label: 'DC बॅटरी / CT-PT' },
  { id: 'dfccil_loss', label: 'DFCCIL / लॉस' }
];

export const QUICK_TOPICS: DiagnosticTopicChip[] = [
  { id: 'q_live', category: 'live', label: 'उपकेंद्र लाइव्ह आरोग्य स्कॅन', query: 'उपकेंद्राची लाइव्ह सद्यस्थिती स्कॅन करा' },
  { id: 'q_repeat', category: 'live', label: 'सर्वाधिक ट्रिप होणारा फीडर', query: 'सर्वाधिक ट्रिप होणारा फीडर कोणता' },
  { id: 'q_buchholz', category: 'transformer', label: 'Buchholz अलार्म / ट्रिप', query: 'बुकोल्झ रिले ट्रिप झाले' },
  { id: 'q_oti', category: 'transformer', label: 'OTI / WTI तापमान वाढले', query: 'OTI WTI तापमान जास्त आहे' },
  { id: 'q_oltc', category: 'transformer', label: 'OLTC / PRV / तेल गळती', query: 'OLTC आणि PRV फॉल्ट' },
  { id: 'q_diff', category: 'transformer', label: '87T Differential / 86 Master Trip', query: '87T differential master trip 86' },
  { id: 'q_oc_ef', category: 'feeder_relay', label: '11 kV फीडर O/C किंवा E/F ट्रिप', query: '11 kV फीडर O/C E/F ट्रिप' },
  { id: 'q_33inc', category: 'feeder_relay', label: '33 kV मेन इनकमर ट्रिप', query: '33 kV इनकमर ट्रिप सफाळे' },
  { id: 'q_vcb', category: 'vcb_switchgear', label: 'VCB बंद / चालू होत नाही', query: 'VCB close होत नाही spring charge' },
  { id: 'q_tcs', category: 'vcb_switchgear', label: 'Trip Circuit Fault (TCS 95)', query: 'trip circuit supervision fail' },
  { id: 'q_iso_la', category: 'vcb_switchgear', label: 'आयसोलेटर स्पार्किंग / LA फॉल्ट', query: 'आयसोलेटर स्पार्किंग किंवा LA फॉल्ट' },
  { id: 'q_dc', category: 'dc_pt_ct', label: '30V DC बॅटरी / अर्थ फॉल्ट', query: 'DC बॅटरी व्होल्टेज कमी अर्थ फॉल्ट' },
  { id: 'q_pt_ct', category: 'dc_pt_ct', label: 'PT फ्यूज / CT ओपन सर्किट', query: 'PT fuse blown CT open circuit' },
  { id: 'q_dfccil', category: 'dfccil_loss', label: 'DFCCIL केबल व मीटरिंग क्युबिकल', query: 'DFCCIL एक्सप्रेस फीडर केबल मीटरिंग क्युबिकल' },
  { id: 'q_loss', category: 'dfccil_loss', label: 'लॉस जास्त किंवा निगेटिव्ह (-%)', query: 'सबस्टेशन लॉस जास्त किंवा निगेटिव्ह येत आहे' },
  { id: 'q_volt_cap', category: 'dfccil_loss', label: 'व्होल्टेज कमी-जास्त / कॅपॅसिटर बँक', query: '11 kV व्होल्टेज कमी जास्त कॅपॅसिटर बँक' }
];

const KNOWLEDGE_BASE: KnowledgeEntry[] = [
  {
    id: 'buchholz',
    category: 'transformer',
    title: 'Buchholz Relay अलार्म / ट्रिप निदान',
    subtitle: '5 MVA Power T/F No. 1 व No. 2 (Telawne, ONAN)',
    severity: 'critical',
    severityLabel: 'तात्काळ तपासणी आवश्यक',
    keywords: [
      'buchholz', 'bukholz', 'बुकोल्झ', 'बुखोल्झ', 'बुकोलज', 'गॅस', 'gas', 'oil surge', 'ट्रान्सफॉर्मर ट्रिप', 'transformer trip'
    ],
    summary:
      'Buchholz अलार्म म्हणजे ट्रान्सफॉर्मर टाकीत हळूहळू गॅस जमा होणे किंवा तेलाची पातळी कमी होणे; तर Buchholz ट्रिप म्हणजे अंतर्गत मोठा बिघाड किंवा अचानक तेलाचा झटका (oil surge) दर्शवते.',
    causes: [
      'अंतर्गत वाइंडिंग शॉर्ट-सर्किट, इंटर-टर्न फॉल्ट किंवा कोअर इन्सुलेशन खराब होणे (गॅस निर्माण होणे).',
      'कन्झर्वेटर टँकमधील तेलाची पातळी MOG मिनिमम मार्कखाली जाणे किंवा मोठ्या तेल गळतीमुळे हवा शिरणे.',
      'नवीन तेल फिल्टरेशननंतर हवेचे बुडबुडे (air pocket) अडकणे.',
      'Buchholz रिलेची वायरिंग शॉर्ट होणे, टर्मिनल बॉक्समध्ये पाणी शिरणे किंवा मर्क्युरी/फ्लोट स्विच सदोष असणे.'
    ],
    steps: [
      'Buchholz रिलेच्या inspection window मधून गॅस जमा आहे का व त्याचा रंग तपासा (रंगहीन = हवा; पिवळसर/पांढरट = पेपर इन्सुलेशन; काळा/राखाडी = तेल/आर्किंग).',
      'कन्झर्वेटरवरील MOG (Magnetic Oil Gauge) पातळी, सिलिका जेल ब्रीदरचा रंग आणि टाकी/व्हॉल्व्हमधून तेल गळती तपासा.',
      'फक्त अलार्म असल्यास व गॅस रंगहीन हवा असल्यास petcock मधून गॅस सॅम्पल घेऊन हवा काढून टाका व पुन्हा गॅस जमा होतो का निरीक्षण करा.',
      'Buchholz ट्रिप असल्यास T/F चे HV व LV दोन्ही आयसोलेटर ओपन करून टेस्टिंग टीमला बोलवा — Insulation Resistance (Megger), Winding Resistance, Ratio Test व तेलाची BDV/DGA टेस्ट करूनच पुढील निर्णय घ्या.',
      'टर्मिनल बॉक्समधील कंट्रोल केबल व 30V DC वायरिंगमध्ये आर्द्रता किंवा शॉर्ट सर्किट नाही याची खात्री करा.'
    ],
    safetyNote:
      'महत्त्वाची सुरक्षा सूचना: Buchholz TRIP झाल्यानंतर अंतर्गत तपासणी (IR/Megger व गॅस/तेल तपासणी) केल्याशिवाय ट्रान्सफॉर्मर कधीही पुन्हा चार्ज करू नका. गॅस ज्वलनशील असू शकतो — जवळ उघडी ज्योत किंवा स्पार्क टाळा.',
    sartodiNotes: (sub) => {
      const tfs = sub.nameplates.transformers.filter((t) => t.id === 'tf_1' || t.id === 'tf_2');
      const notes = tfs.map(
        (t) => `${t.name} (${t.serialNo}) — ${t.oilQty}, Rated: ${t.ratedCurrent}, स्थिती: ${t.status}`
      );
      notes.push('लोड ट्रान्सफर आवश्यक असल्यास 11 kV G.O. Bus Coupler वापरण्यापूर्वी टॅप पोझिशन (Normal Tap 5) व व्होल्टेज समान असल्याची खात्री करा.');
      return notes;
    },
    followUps: [
      { label: 'OTI / WTI तापमान तपासणी', query: 'OTI WTI तापमान जास्त आहे' },
      { label: 'OLTC व PRV फॉल्ट', query: 'OLTC आणि PRV फॉल्ट' },
      { label: 'बिघाड रजिस्टरमध्ये नोंदवा', navigateTo: 'faults' },
      { label: 'SLD उघडा', navigateTo: 'sld' }
    ]
  },
  {
    id: 'oti_wti',
    category: 'transformer',
    title: 'OTI / WTI उच्च तापमान अलार्म व ट्रिप निदान',
    subtitle: 'तेल व वाइंडिंग तापमान नियंत्रण (Oil Rise 45°C / Wdg 50°C)',
    severity: 'warning',
    severityLabel: 'तातडीने लोड व कूलिंग तपासा',
    keywords: [
      'oti', 'wti', 'ओटीआय', 'डब्ल्यूटीआय', 'temperature', 'तापमान', 'गरम', 'overheat', 'heating', 'thermal', 'radiator'
    ],
    summary:
      'OTI (Oil Temperature Indicator) किंवा WTI (Winding Temperature Indicator) अलार्म/ट्रिप म्हणजे ट्रान्सफॉर्मरवरील लोड मर्यादेपेक्षा जास्त असणे, कूलिंग अवरुद्ध होणे किंवा सेन्सर/कॅपिलरी सदोष असणे.',
    causes: [
      'ट्रान्सफॉर्मरवर सतत जास्त लोड (5 MVA क्षमतेसाठी HV > 87.5 A किंवा LV > 262.4 A च्या जवळपास किंवा जास्त).',
      'रेडिएटरचे व्हॉल्व्ह अर्धवट बंद असणे, रेडिएटर फिनवर धूळ/कचरा साचणे किंवा तेलाची पातळी कमी असणे.',
      'OTI/WTI सेन्सर पॉकेटमधील तेल सुकणे, कॅपिलरी ट्यूब खराब होणे किंवा WTI CT (263/5 A) सर्किटमध्ये बिघाड.',
      'ट्रान्सफॉर्मरच्या दोन युनिट्समध्ये लोड असमान वाटप होणे किंवा एका बाजूचा टॅप चुकीचा असणे.'
    ],
    steps: [
      'सध्याचा HV व LV अँपिअर लोड मोजा — 5 MVA साठी HV मर्यादा 87.48 A आणि LV मर्यादा 262.44 A आहे.',
      'रेडिएटरच्या वरच्या व खालच्या दोन्ही बटरफ्लाय व्हॉल्व्ह पूर्ण OPEN स्थितीत असल्याची खात्री करा; वरच्या व खालच्या रेडिएटर पाईपचे तापमान हाताने/इन्फ्रारेड गनने तपासा.',
      'कन्झर्वेटर MOG तेलाची पातळी तपासा आणि गरज असल्यास शेजारच्या ट्रान्सफॉर्मरवर लोड संतुलित करा.',
      'मार्शलिंग बॉक्समध्ये OTI व WTI सेटिंग्ज तपासा (साधारणतः OTI Alarm 80°C / Trip 90°C; WTI Alarm 85°C / Trip 95°C).',
      'प्रत्यक्ष टँक थंड असूनही मीटर जास्त रीडिंग दाखवत असल्यास कॅपिलरी, मर्क्युरी स्विच व सेन्सर पॉकेटमधील तेल तपासा.'
    ],
    safetyNote:
      'वाइंडिंग तापमान 95°C पेक्षा जास्त दीर्घकाळ राहिल्यास पेपर इन्सुलेशन कायमचे कमकुवत होते. ओव्हरलोड असल्यास तात्काळ फीडर शेअरिंग किंवा लोड शेडिंग करा.',
    sartodiNotes: (sub) => {
      const latestLoad = sub.loads[0];
      const out: string[] = [
        'सरतोडी 5 MVA T/F-1 व T/F-2: Rated HV = 87.48 A, Rated LV = 262.44 A, WTI CT = 263/5 A (ONAN).'
      ];
      if (latestLoad) {
        out.push(`ताजी लोड नोंद (${latestLoad.date} ${latestLoad.time}): ${latestLoad.tfLoad || `TF1: ${latestLoad.tf1Amp || '-'} A | TF2: ${latestLoad.tf2Amp || '-'} A`}`);
      }
      return out;
    },
    followUps: [
      { label: 'Buchholz अलार्म / ट्रिप', query: 'बुकोल्झ रिले ट्रिप झाले' },
      { label: 'OLTC टॅप चेंजर फॉल्ट', query: 'OLTC आणि PRV फॉल्ट' },
      { label: 'Min-Max लोड तपासा', navigateTo: 'mmreport' }
    ]
  },
  {
    id: 'oltc_prv',
    category: 'transformer',
    title: 'OLTC (CTR EO-16) / OSR / PRV फॉल्ट निदान',
    subtitle: 'ऑन-लोड टॅप चेंजर व प्रेशर रिलीफ व्हॉल्व्ह सुरक्षा',
    severity: 'critical',
    severityLabel: 'गंभीर — अंतर्गत प्रेशर/स्विच तपासणी',
    keywords: [
      'oltc', 'ओएलटीसी', 'tap', 'टॅप', 'prv', 'पीआरव्ही', 'osr', 'oil surge', 'oil leak', 'तेल गळती', 'conservator', 'breather', 'सिलिका'
    ],
    summary:
      'OSR (Oil Surge Relay) किंवा PRV (Pressure Relief Valve) ऑपरेट होणे हे OLTC डायव्हर्टर टँक किंवा मुख्य टाकीत अचानक दाब वाढल्याचे लक्षण आहे; तर टॅप अडकणे हे मोटर ड्राइव्ह/लिमिट स्विच फॉल्टमुळे होते.',
    causes: [
      'OLTC डायव्हर्टर स्विच कॉन्टॅक्ट्स खराब होऊन आर्किंग होणे (OSR ट्रिप).',
      'मुख्य टाकीत तात्काळ शॉर्ट-सर्किटमुळे प्रेशर वाढून PRV पिन वर येणे व तेल उडणे.',
      'OLTC मोटर ड्राइव्ह सप्लाय (415V/230V AC) फ्यूज उडणे, ओव्हरलोड रिले ट्रिप होणे किंवा आउट-ऑफ-स्टेप/लिमिट स्विच अडकणे.',
      'OLTC मधील तेलाची BDV कमी होणे (ओलावा किंवा कार्बन साचणे).'
    ],
    steps: [
      'PRV फ्लॅग / मायक्रोस्विच वर आला आहे का आणि आजूबाजूला तेल उडले आहे का याची प्रत्यक्ष पाहणी करा.',
      'OLTC डायव्हर्टर कन्झर्वेटरमधील तेलाची पातळी व OSR रिले फ्लॅग तपासा.',
      'टॅप बदलत नसल्यास OLTC मोटर ड्राइव्ह बॉक्समधील MCB, कॉन्टॅक्टर, लोकल/रिमोट सिलेक्टर आणि मेकॅनिकल टॅप इंडिकेटर तपासा.',
      'दोनही ट्रान्सफॉर्मर पॅरलल चालवायचे असल्यास दोन्हींचा टॅप क्रमांक (Normal Tap 5 = 33,000 V) तंतोतंत समान असल्याची खात्री करा.',
      'OSR किंवा PRV ट्रिप असल्यास ट्रान्सफॉर्मर आयसोलेट करून OLTC डायव्हर्टर ऑइल BDV तपासणी व कॉन्टॅक्ट निरीक्षण केल्याशिवाय चार्ज करू नका.'
    ],
    safetyNote:
      'टॅप चेंजर अर्धवट स्थितीत (mid-tap) अडकल्यास ट्रान्सफॉर्मर चार्ज करू नका किंवा हँडलने जबरदस्ती फिरवू नका — आधी दोन्ही बाजूंचे ब्रेकर व आयसोलेटर ओपन करा.',
    sartodiNotes: () => [
      'सरतोडी OLTC तपशील: CTR Pune / EO 16, 17 टॅप्स (34,650 V ते 28,050 V, 1.25%/step, Normal Tap 5 = 33,000 V, OLTC Oil: 380 L).'
    ],
    followUps: [
      { label: 'Buchholz निदान', query: 'बुकोल्झ रिले ट्रिप झाले' },
      { label: 'नेमप्लेट तपशील पहा', navigateTo: 'equipment' },
      { label: 'बिघाड नोंदवा', navigateTo: 'faults' }
    ]
  },
  {
    id: 'diff_86',
    category: 'transformer',
    title: '87T Differential / REF / 86 Master Trip निदान',
    subtitle: 'झोन प्रोटेक्शन व लॉकआउट रिले तपासणी',
    severity: 'critical',
    severityLabel: 'तात्काळ बंद — रिसेटपूर्वी तपासणी बंधनकारक',
    keywords: [
      '87', '87t', 'differential', 'डिफरन्शिअल', 'ref', '86', 'master trip', 'मास्टर ट्रिप', 'lockout', 'लॉकआउट', 'hv lv both trip'
    ],
    summary:
      '87T किंवा REF सह 86 Master Trip ऑपरेट झाल्यास ट्रान्सफॉर्मरच्या HV CT आणि LV CT मधील संरक्षण क्षेत्रात (Protection Zone) बिघाड किंवा CT सर्किटमध्ये दोष असल्याचे संकेत मिळतात.',
    causes: [
      'ट्रान्सफॉर्मर वाइंडिंग किंवा HV/LV बुशिंग फ्लॅशओव्हर / केबल टर्मिनेशन फॉल्ट.',
      'HV किंवा LV CT सेकंडरी वायरिंग लूज असणे, पोलॅरिटी उलट होणे किंवा एक फेज CT ओपन होणे.',
      '33 kV किंवा 11 kV बुशिंगवर पक्षी/सरडा बसून फेज-टू-अर्थ फ्लॅशओव्हर होणे.',
      'अंतर्गत Buchholz/PRV/WTI सिग्नल 86 Master Trip द्वारे दोन्ही बाजूंचे ब्रेकर ट्रिप करणे.'
    ],
    steps: [
      'कंट्रोल पॅनेलवरील सर्व रिले फ्लॅग्ज व इव्हेंट लॉग (कोणता फेज R/Y/B, फॉल्ट करंट व टाइमस्टॅम्प) त्वरित लिहून ठेवा — रिसेट करण्यापूर्वी फोटो घ्या.',
      'ट्रान्सफॉर्मरच्या HV व LV बुशिंग्ज, सर्ज अरेस्टर (LA), केबल बॉक्स व बसबारवर कोणत्याही जळालेल्या/स्पार्कच्या खुणा आहेत का प्रत्यक्ष तपासा.',
      'Buchholz, PRV, OSR, OTI, WTI यापैकी कोणताही यांत्रिक रिले ऑपरेट झाला आहे का तपासा.',
      'सर्व बाह्य बाबी स्वच्छ असल्यास टेस्टिंग विभागाकडून ट्रान्सफॉर्मर IR (Megger), Turns Ratio व CT सेकंडरी सर्किट तपासणी करून घ्या.',
      'सर्व तपासणी ओके आल्यानंतरच 86 Master Trip रिले हँड-रिसेट करा आणि अनुमतीनंतर ट्रान्सफॉर्मर चार्ज करा.'
    ],
    safetyNote:
      '87T किंवा 86 Master Trip आल्यावर कारण न शोधता "ट्रायल चार्ज" (trial charging) अजिबात करू नका — यामुळे 5 MVA ट्रान्सफॉर्मरचे मोठे नुकसान होऊ शकते.',
    sartodiNotes: (sub) => {
      const ct1 = sub.nameplates.cts.find((c) => c.id === 'ct_tf1');
      const ct2 = sub.nameplates.cts.find((c) => c.id === 'ct_tf2');
      return [
        `T/F-1 HV CT: ${ct1?.connectedRatio || '600/300/1-1 A'} (MF 900) | LV-1 CT: 400/5 A (MF 80)`,
        `T/F-2 HV CT: ${ct2?.connectedRatio || '400/200/100/1 A'} (MF 600) | LV-2 CT: 600/300/5 A (MF 60)`
      ];
    },
    followUps: [
      { label: 'Buchholz निदान', query: 'बुकोल्झ रिले ट्रिप झाले' },
      { label: 'CT ओपन सर्किट तपासणी', query: 'PT fuse blown CT open circuit' },
      { label: 'ट्रिपिंग नोंद करा', navigateTo: 'tripping' }
    ]
  },
  {
    id: 'feeder_oc_ef',
    category: 'feeder_relay',
    title: '11 kV आउटगोइंग फीडर O/C (50/51) व E/F (50N/51N) ट्रिप निदान',
    subtitle: 'सफाळा (205), DFCCIL (204), नवघर (203), पारगाव (201)',
    severity: 'warning',
    severityLabel: 'फॉल्ट फेज व पेट्रोलिंग तपासणी',
    keywords: [
      'o/c', 'oc', 'overcurrent', 'ओव्हरकरंट', 'e/f', 'ef', 'earth fault', 'अर्थ फॉल्ट', '50', '51', '50n', '51n',
      'feeder trip', 'फीडर ट्रिप', 'saphala', 'सफाळा', 'navghar', 'नवघर', 'pargaon', 'पारगाव', '205', '203', '201', 'instantaneous', 'idmt', 'ट्रिप झाले', 'फॉल्ट'
    ],
    summary:
      'O/C (50/51) म्हणजे फेज-टू-फेज शॉर्ट सर्किट किंवा जास्त लोड; तर E/F (50N/51N) म्हणजे एखादा फेज जमिनीशी (पोल, झाडाची फांदी, तुटलेला कंडक्टर किंवा पंक्चर इन्सुलेटर) संपर्कात येणे.',
    causes: [
      'तात्पुरता (Transient) फॉल्ट: पक्षी/प्राणी, वाऱ्याने तारा एकमेकींना लागणे किंवा झाडाच्या फांद्यांचा स्पर्श.',
      'कायमस्वरूपी (Permanent) फॉल्ट: पिन/डिस्क इन्सुलेटर पंक्चर, जम्पर तुटणे, DTC वरील D.O. फ्यूज/LA खराब होणे किंवा कंडक्टर तुटून पडणे.',
      'उपकेंद्रातील आउटगोइंग केबल टर्मिनेशन, Line Isolator कॉन्टॅक्ट किंवा LA फेल होणे.',
      'IDMT रिले सेटिंग कमी असणे किंवा पीक तासांत फीडर ओव्हरलोड होणे.'
    ],
    steps: [
      'रिले पॅनेलवर कोणता इंडिकेशन आला ते नोंदवा: Instantaneous (High-set = उपकेंद्राजवळ मोठा फॉल्ट) की IDMT (लांबचा फॉल्ट किंवा ओव्हरलोड), आणि कोणता फेज (R/Y/B किंवा E/F).',
      'उपकेंद्र यार्डमध्ये त्या बेचा VCB, Line Isolator, LA आणि आउटगोइंग जम्परवर स्पार्क किंवा फ्लॅशओव्हर नाही याची खात्री करा.',
      'फक्त 1 वेळा नियमबद्ध Trial Charging करा (Instantaneous भारी फॉल्ट करंट किंवा लाईनमनच्या इशाऱ्याशिवाय पुन्हा ट्रायल घेऊ नका).',
      'ट्रायल टिकला नाही (hold होत नाही) तर ब्रेकर OPEN ठेवून, Line Isolator उघडा, Earth Switch/डिस्चार्ज रॉड लावून लाईन स्टाफला सेक्शनल पेट्रोलिंगसाठी LC (Line Clear) द्या.',
      'E/F असल्यास प्रामुख्याने त्या फेजचे पिन इन्सुलेटर, झाडांच्या फांद्या आणि वितरण रोहित्रांचे (DTC) LA/HG फ्यूज तपासा.'
    ],
    safetyNote:
      'वारंवार ट्रायल चार्जिंग (repeated reclosing) टाळा — त्यामुळे VCB चे कॉन्टॅक्ट्स, CT व 5 MVA ट्रान्सफॉर्मर वाइंडिंगवर मोठा यांत्रिक ताण येतो. LC दिल्यानंतरच लाईनवर काम करू द्या.',
    sartodiNotes: (sub) => {
      const recent = sub.trips.slice(0, 3);
      const out = ['SLD रचना: सर्व आउटगोइंग फीडर्सवर LA च्या आधी Line Isolator बसवलेला आहे — यार्ड फॉल्ट वेगळा करण्यासाठी त्याचा वापर करा.'];
      if (recent.length > 0) {
        out.push(
          `ताज्या ट्रिपिंग नोंदी: ${recent
            .map((t) => `${t.feeder} (${t.date} ${t.offTime}, ${t.relay})`)
            .join(' | ')}`
        );
      }
      return out;
    },
    followUps: [
      { label: 'सर्वाधिक ट्रिप होणारा फीडर पहा', query: 'सर्वाधिक ट्रिप होणारा फीडर कोणता' },
      { label: 'DFCCIL केबल व क्युबिकल तपासणी', query: 'DFCCIL एक्सप्रेस फीडर केबल मीटरिंग क्युबिकल' },
      { label: 'ट्रिपिंग रजिस्टर उघडा', navigateTo: 'tripping' },
      { label: 'SLD उघडा', navigateTo: 'sld' }
    ]
  },
  {
    id: 'incomer_33kv',
    category: 'feeder_relay',
    title: '33 kV मेन इनकमर (सफाळे लाईन) ट्रिप / सप्लाय फेल निदान',
    subtitle: 'संपूर्ण उपकेंद्र ब्लॅकआउट / इनकमिंग फॉल्ट समन्वय',
    severity: 'critical',
    severityLabel: 'संपूर्ण उपकेंद्र प्रभावित — तत्काळ समन्वय',
    keywords: [
      '33 kv', '33kv', 'incomer', 'इनकमर', 'ब्लॅकआउट', 'blackout', 'सफाळे लाईन', 'incoming fail', 'supply fail', 'मेन लाईन'
    ],
    summary:
      '33 kV इनकमर सप्लाय गेल्यावर किंवा 33 kV मेन ब्रेकर ट्रिप झाल्यावर तो बिघाड सफाळे सोर्स बाजूचा आहे की आपल्या उपकेंद्रातील बसबार/ट्रान्सफॉर्मर बाजूचा आहे हे त्वरित वेगळे करणे महत्त्वाचे असते.',
    causes: [
      'सफाळे (Source EHV/33 kV) बाजूला 33 kV लाईनवर O/C किंवा E/F फॉल्ट येऊन तिकडून ब्रेकर ट्रिप होणे.',
      'उपकेंद्रातील 33 kV बसबार, 33 kV PT, LA किंवा कोणत्याही एका Power T/F च्या HV बाजूला फॉल्ट येऊन बॅकअप म्हणून 33 kV इनकमर ट्रिप होणे.',
      '11 kV फीडरचा VCB फेल होऊन (Breaker Fail) बॅकअप प्रोटेक्शनने वरचा 33 kV इनकमर ट्रिप करणे.',
      '33 kV PT फ्यूज किंवा अंडर-व्होल्टेज रिले ऑपरेट होणे.'
    ],
    steps: [
      'आपल्या 33 kV इनकमर पॅनेलवर रिले फ्लॅग आला आहे का तपासा: कोणताही फ्लॅग नसून फक्त 33 kV व्होल्टेज शून्य (0 kV) असेल तर सफाळे सोर्स बाजूला ट्रिपिंग झाले आहे — तात्काळ सोर्स कंट्रोल रूमशी संपर्क साधा.',
      'जर आपल्या 33 kV इनकमरवर O/C किंवा E/F फ्लॅग आला असेल तर दोन्ही Power T/F (T/F-1 व T/F-2) आणि सर्व 11 kV फीडर्सचे रिले फ्लॅग्ज तपासा.',
      'यार्डमध्ये 33 kV LA, 33 kV PT GOD, 33 kV CT व दोन्ही T/F HV बुशिंग्जची दृश्य पाहणी करा.',
      'ब्लॅकआउट दरम्यान 30V DC बॅटरी व्होल्टेजवर लक्ष ठेवा आणि सर्व आउटगोइंग 11 kV ब्रेकर OPEN स्थितीत ठेवून टप्प्याटप्प्याने (1. 33 kV Incomer → 2. T/F-1 & T/F-2 → 3. 11 kV फीडर्स एक-एक करून) लोड चार्ज करा.',
      'सप्लाय येताच 63 kVA Station T/F (DTC) व बॅटरी चार्जर सुरू झाल्याची खात्री करा.'
    ],
    safetyNote:
      'सर्व 11 kV फीडर्स एकाच वेळी (Cold Load Pickup) चालू ठेवू नका — त्यामुळे इनरश करंटमुळे ट्रान्सफॉर्मर किंवा 33 kV इनकमर पुन्हा ट्रिप होऊ शकतो.',
    sartodiNotes: (sub) => [
      `33 kV इनकमर CT: ${sub.nameplates.cts.find((c) => c.id === 'ct_33main')?.connectedRatio || '200/100/1-1 A'} (MF 600) | 33 kV PT GOD स्थिती: ${sub.switches.pt33GodClosed ? 'CLOSED (ON)' : 'OPEN (OFF)'}.`
    ],
    followUps: [
      { label: '30V DC बॅटरी तपासणी', query: 'DC बॅटरी व्होल्टेज कमी अर्थ फॉल्ट' },
      { label: '87T / 86 Master Trip निदान', query: '87T differential master trip 86' },
      { label: 'SLD उघडा', navigateTo: 'sld' }
    ]
  },
  {
    id: 'vcb_close_fail',
    category: 'vcb_switchgear',
    title: 'VCB बंद (Close) किंवा चालू होत नाही / Spring Charge फॉल्ट',
    subtitle: '33 kV व 11 kV व्हॅक्यूम सर्किट ब्रेकर मेकॅनिझम व कंट्रोल सर्किट',
    severity: 'warning',
    severityLabel: 'इंटरलॉक व DC सर्किट तपासा',
    keywords: [
      'vcb', 'व्हीसीबी', 'breaker', 'ब्रेकर', 'close होत नाही', 'चालू होत नाही', 'spring', 'स्प्रिंग', 'closing coil', 'trip coil', 'interlock', 'anti pumping', 'rack'
    ],
    summary:
      'VCB क्लोज कमांडला प्रतिसाद देत नसल्यास 90% वेळा इंटरलॉक (86 रिले रिसेट नसणे, स्प्रिंग डिस्चार्ज, लोकल/रिमोट स्विच चुकीचा, किंवा DC फ्यूज उडणे) हे कारण असते.',
    causes: [
      '86 Master Trip रिले अद्याप रिसेट केलेला नसणे (क्लोजिंग सर्किट ब्लॉक असते).',
      'स्प्रिंग चार्ज मोटरचा AC/DC सप्लाय फेल, लिमिट स्विच सदोष किंवा स्प्रिंग डिस्चार्ज अवस्थेत असणे.',
      'क्लोजिंग कॉईल जळणे (coil open), कंट्रोल DC फ्यूज/MCB ट्रिप असणे किंवा ऑक्झिलरी कॉन्टॅक्ट (52b) खराब असणे.',
      'TNC स्विच किंवा Local/Remote सिलेक्टर स्विच चुकीच्या स्थितीत असणे, किंवा अँटी-पंपिंग रिले (94/K0) अडकणे.',
      'ब्रेकर ट्रॉली पूर्ण "SERVICE" पोझिशनवर रॅक-इन नसणे किंवा अर्थ स्विच इंटरलॉक सक्रिय असणे.'
    ],
    steps: [
      'प्रथम तपासा: 86 Master Trip रिले रिसेट आहे का? Local/Remote स्विच योग्य पोझिशनवर आहे का?',
      'ब्रेकरवरील "SPRING CHARGED" इंडिकेटर पिवळा/चार्ज आहे का पहा; नसल्यास मोटर MCB/फ्यूज तपासा व आवश्यक असल्यास मॅन्युअल हँडलने स्प्रिंग चार्ज करून पहा.',
      'कंट्रोल पॅनेलमधील DC कंट्रोल सप्लाय (30V DC) आणि Closing/Tripping MCB चालू आहेत का तपासा.',
      'TNC स्विचने क्लोज कमांड देताना क्लोजिंग कॉईलवर व्होल्टेज येत आहे का मल्टीमीटरने मोजा; व्होल्टेज येऊनही ब्रेकर लागत नसेल तर क्लोजिंग कॉईल किंवा यांत्रिक लॅच तपासा.',
      'तातडीचा पर्याय: एखाद्या 11 kV आउटगोइंग फीडरचा VCB बंद पडला असल्यास, शेजारच्या फीडरच्या बायपास स्विचद्वारे (लोड मर्यादा तपासून) तात्पुरता पुरवठा देता येतो का ते SLD वर तपासा.'
    ],
    safetyNote:
      'VCB मध्ये यांत्रिक समस्या असताना दरवाजा उघडून स्प्रिंग मेकॅनिझममध्ये हात घालू नका — चार्ज्ड स्प्रिंग अचानक सुटल्यास गंभीर दुखापत होऊ शकते. आधी स्प्रिंग डिस्चार्ज व DC सप्लाय बंद करा.',
    sartodiNotes: (sub) => {
      const activeByp = Object.entries(sub.switches)
        .filter(([k, v]) => k.startsWith('byp_') && v)
        .map(([k]) => k);
      return [
        `एकूण नोंदणीकृत VCBs: ${sub.nameplates.vcbs.length}.`,
        activeByp.length > 0
          ? `सध्या सक्रिय बायपास स्विचेस: ${activeByp.join(', ')}`
          : 'सध्या सर्व 11 kV बायपास स्विचेस OPEN (सामान्य) स्थितीत आहेत.'
      ];
    },
    followUps: [
      { label: 'Trip Circuit Supervision (TCS 95)', query: 'trip circuit supervision fail' },
      { label: '30V DC बॅटरी तपासणी', query: 'DC बॅटरी व्होल्टेज कमी अर्थ फॉल्ट' },
      { label: 'SLD वर बायपास पहा', navigateTo: 'sld' }
    ]
  },
  {
    id: 'tcs_95',
    category: 'vcb_switchgear',
    title: 'Trip Circuit Supervision (TCS / 95) फॉल्ट अलार्म निदान',
    subtitle: 'ट्रिप कॉईल हेल्दीनेस व DC ट्रिपिंग पाथ तपासणी',
    severity: 'critical',
    severityLabel: 'तातडीचे — फॉल्ट आल्यास ब्रेकर ट्रिप होणार नाही!',
    keywords: [
      'tcs', 'trip circuit', '95', 'ट्रिप सर्किट', 'trip coil', 'ट्रिप कॉईल', 'healthy', 'ब्रेकर ट्रिप होत नाही'
    ],
    summary:
      'TCS (Trip Circuit Supervision) अलार्म म्हणजे संबंधित VCB चे ट्रिपिंग सर्किट तुटले आहे — या अवस्थेत फीडरवर फॉल्ट आल्यास हा ब्रेकर ट्रिप होणार नाही व वरचा ट्रान्सफॉर्मर/इनकमर ट्रिप होईल.',
    causes: [
      'ट्रिपिंग सर्किटचा DC फ्यूज/MCB उडणे किंवा लूज होणे.',
      'VCB ची Trip Coil जळणे (open circuit) किंवा प्लग-सॉकेट (umbilical cord) सैल होणे.',
      'VCB ऑक्झिलरी कॉन्टॅक्ट्स (52a / 52b) वर कार्बन साचून संपर्क तुटणे.',
      'कंट्रोल पॅनेल ते VCB केबलमधील लूज टर्मिनेशन किंवा तुटलेली वायर.'
    ],
    steps: [
      'संबंधित पॅनेलमधील DC Trip MCB व कंट्रोल फ्यूज तपासा आणि DC व्होल्टेज (≈30–32V DC) उपलब्ध आहे का मोजा.',
      'ब्रेकरच्या कंट्रोल प्लग (Secondary isolating contact) व टर्मिनल ब्लॉकवरील ट्रिप वायर्स घट्ट आहेत का तपासा.',
      'प्री-क्लोज व पोस्ट-क्लोज दोन्ही स्थितींत TCS रिले इंडिकेशन तपासा (केवळ एका स्थितीत अलार्म येत असेल तर 52a/52b ऑक्झिलरी कॉन्टॅक्ट सदोष आहे).',
      'DC सप्लाय बंद करून Trip Coil चा रेझिस्टन्स मल्टीमीटरने मोजा (ओपन = इन्फिनिट रेझिस्टन्स असल्यास कॉईल बदलावी लागेल).',
      'दुरुस्ती होईपर्यंत तो फीडर असुरक्षित ठेवू नका — तात्काळ वरिष्ठांना कळवून योग्य प्रोटेक्शन किंवा बायपास व्यवस्था करा.'
    ],
    safetyNote:
      'TCS फॉल्ट दुर्लक्षित करू नका! ट्रिप सर्किट अकार्यक्षम असताना फीडर सुरू ठेवल्यास फॉल्टवेळी संपूर्ण 5 MVA ट्रान्सफॉर्मर ट्रिप होण्याचा धोका असतो.',
    followUps: [
      { label: 'VCB क्लोजिंग फॉल्ट', query: 'VCB close होत नाही spring charge' },
      { label: '30V DC बॅटरी निदान', query: 'DC बॅटरी व्होल्टेज कमी अर्थ फॉल्ट' },
      { label: 'बिघाड नोंदवा', navigateTo: 'faults' }
    ]
  },
  {
    id: 'isolator_la',
    category: 'vcb_switchgear',
    title: 'आयसोलेटर स्पार्किंग / हॉटस्पॉट किंवा LA (Lightning Arrester) फॉल्ट',
    subtitle: '33 kV / 11 kV यार्ड स्विचगियर व सर्ज संरक्षण',
    severity: 'warning',
    severityLabel: 'यार्ड निरीक्षण व तात्काळ शटडाऊन नियोजन',
    keywords: [
      'isolator', 'आयसोलेटर', 'spark', 'स्पार्क', 'sparking', 'hotspot', 'लाल', 'la', 'lightning arrester', 'अरेस्टर', 'bushing', 'insulator', 'busbar', 'god', 'go switch', 'do fuse'
    ],
    summary:
      'आयसोलेटर ब्लेड किंवा जम्पर क्लॅम्पवर स्पार्किंग/लालसरपणा म्हणजे हाय-कॉन्टॅक्ट रेझिस्टन्स (लूज कॉन्टॅक्ट); तर LA क्रॅक होणे किंवा आवाज येणे म्हणजे सर्ज अरेस्टर पंक्चर होऊन अर्थ फॉल्ट होण्याचा धोका आहे.',
    causes: [
      'आयसोलेटर फिक्स्ड कॉन्टॅक्ट फिंगर्स सैल होणे, ऑक्सिडेशन होणे किंवा ऑपरेटिंग रॉड अलाइनमेंट बिघडणे.',
      'PG क्लॅम्प किंवा बाय-मेटॅलिक कनेक्टर सैल होऊन ओव्हरहिटिंग (हॉटस्पॉट) होणे.',
      'विजेचा कडकडाट किंवा स्विचिंग सर्जमुळे ZnO LA मधील डिस्क खराब होऊन लीकेज करंट वाढणे.',
      '63 kVA स्टेशन ट्रान्सफॉर्मरचा D.O. फ्यूज एलिमेंट खराब होणे किंवा कॉन्टॅक्ट जळणे.'
    ],
    steps: [
      'रात्रीच्या वेळी किंवा थर्मोव्हिजन कॅमेऱ्याने (उपलब्ध असल्यास) स्पार्किंग किंवा लाल झालेल्या कॉन्टॅक्टची अचूक बाजू व फेज (R/Y/B) नोंदवा.',
      'आयसोलेटर कधीही लोडवर (ऑन-लोड) उघडू नका — प्रथम संबंधित VCB ओपन करून करंट शून्य झाल्याची खात्री करा.',
      'नियोजित शटडाऊन व अर्थिंग घेऊन कॉन्टॅक्ट फिंगर्स सँडपेपरने स्वच्छ करा, कॉन्टॅक्ट ग्रीस लावा, स्प्रिंग प्रेशर व अलाइनमेंट व्यवस्थित करा.',
      'LA मध्ये क्रॅक, काळेपणा, हिसिंग आवाज किंवा अर्थिंग स्ट्रिप तुटलेली दिसल्यास त्वरित तो बे बंद करून LA बदला व अर्थिंग तपासा.'
    ],
    safetyNote:
      'ऑन-लोड आयसोलेटर कधीही ऑपरेट करू नका! यामुळे प्रचंड आर्क तयार होऊन ऑपरेटरला गंभीर धोका आणि 3-फेज बसबार फॉल्ट होऊ शकतो.',
    sartodiNotes: () => [
      'सरतोडी SLD: सर्व 6 आउटगोइंग 11 kV फीडर्सवर LA च्या आधी Line Isolator आहे; 11 kV DFCCIL (Bay 204) वर LA नंतर अतिरिक्त Cable Isolator + UG Cable + 11 kV Metering Cubicle आहे.'
    ],
    followUps: [
      { label: 'DFCCIL केबल व क्युबिकल तपासणी', query: 'DFCCIL एक्सप्रेस फीडर केबल मीटरिंग क्युबिकल' },
      { label: 'SLD उघडा', navigateTo: 'sld' },
      { label: 'बिघाड नोंदवा', navigateTo: 'faults' }
    ]
  },
  {
    id: 'dc_battery',
    category: 'dc_pt_ct',
    title: '30V DC बॅटरी बँक / चार्जर व DC अर्थ फॉल्ट निदान',
    subtitle: 'सरतोडी उपकेंद्र — ५ बॅटरी × ३ सेल्स (१५ सेल्स) DC प्रणाली',
    severity: 'critical',
    severityLabel: 'अतिशय महत्त्वाचे — प्रोटेक्शन व ट्रिपिंगचा कणा',
    keywords: [
      'dc', 'डीसी', 'battery', 'बॅटरी', 'charger', 'चार्जर', 'cell', 'सेल', 'sp gr', 'specific gravity', 'स्पेसिफिक ग्रॅव्हिटी', '30v', '110v', 'dc earth', 'बॅटरी लो', 'float', 'boost'
    ],
    summary:
      'DC सप्लाय कमकुवत झाल्यास किंवा दोन्ही पोलवर DC अर्थ फॉल्ट आल्यास रिले व VCB ट्रिपिंग फेल होऊ शकते किंवा विनाकारण (maloperation) ब्रेकर ट्रिप होऊ शकतात.',
    causes: [
      'बॅटरी चार्जरचा AC इनपुट (63 kVA DTC / D.O. Fuse) बंद असणे किंवा चार्जर रेक्टिफायर/फ्यूज उडणे.',
      'एखाद्या सेलमधील इलेक्ट्रोलाईट पातळी कमी होणे, सल्फेशन होणे किंवा कमकुवत सेल (Sp.Gr < 1180 किंवा सेल व्होल्टेज < 2.0 V).',
      'यार्डमधील मार्शलिंग बॉक्स (Buchholz/OTI/WTI/VCB) मध्ये पावसाचे पाणी किंवा आर्द्रता शिरून DC +ve किंवा -ve अर्थ फॉल्ट होणे.',
      'बॅटरी टर्मिनल्सवर पांढरे ऑक्सिडेशन/सल्फेशन साचून कॉन्टॅक्ट रेझिस्टन्स वाढणे.'
    ],
    steps: [
      'चार्जर पॅनेलवर AC Mains ON आहे का, Float/Boost मोड व आउटपुट करंट तपासा (सरतोडी 30V बँकसाठी सामान्य Float व्होल्टेज ~32.0 ते 33.5 V).',
      'प्रत्येक बॅटरीचे व्होल्टेज (साधारण ~6.50 V प्रति 6V युनिट) आणि सर्व 15 सेल्सची Specific Gravity (सामान्य 1200–1220) मोजा; ज्या सेलची Sp.Gr < 1185 असेल त्याला Boost चार्ज व डिस्टिल्ड वॉटर टॉप-अप द्या.',
      'DC Earth Fault शोधण्यासाठी (+ve ते Earth आणि -ve ते Earth व्होल्टेज मोजा — सामान्यतः दोन्ही समान निम्मे म्हणजे ~15–16 V असावेत; एका बाजूला 0 V व दुसऱ्या बाजूला ~30 V आल्यास अर्थ फॉल्ट आहे).',
      'अर्थ फॉल्ट असलेली शाखा शोधण्यासाठी DCDB मधील एकामागोमाग एक आउटगोइंग फीडर MCB काही सेकंदांसाठी OFF करून पुन्हा ON करा — ज्या फीडरने अर्थ फॉल्ट जातो त्याच यार्ड मार्शलिंग बॉक्समधील वायरिंग/आर्द्रता तपासा.',
      'बॅटरी टर्मिनल्स गरम पाण्याने स्वच्छ करून पेट्रोलियम जेली लावा.'
    ],
    safetyNote:
      'DCDB मधील प्रोटेक्शन फीडर तपासताना एका वेळी फक्त १च MCB काही सेकंदांसाठी तपासा आणि बॅटरी रूममध्ये उघडी ज्योत/स्पार्क (हायड्रोजन वायूचा धोका) टाळा.',
    sartodiNotes: (sub) => {
      const latest = sub.battery[0];
      if (!latest) return ['बॅटरी रजिस्टरमध्ये अद्याप ताजी नोंद उपलब्ध नाही.'];
      return [
        `ताजी बॅटरी नोंद (${latest.date} ${latest.time || ''}): DC = ${latest.dcVolt} | चार्जर: ${latest.charger}`,
        `सेल तपशील: ${latest.cellVolt} | शेरा: ${latest.remark}`
      ];
    },
    followUps: [
      { label: 'बॅटरी रजिस्टर उघडा', navigateTo: 'batio' },
      { label: 'Trip Circuit (TCS) निदान', query: 'trip circuit supervision fail' },
      { label: 'VCB बंद होत नाही', query: 'VCB close होत नाही spring charge' }
    ]
  },
  {
    id: 'pt_ct_fault',
    category: 'dc_pt_ct',
    title: 'PT फ्यूज उडणे / व्होल्टेज गायब होणे व CT ओपन-सर्किट निदान',
    subtitle: '33 kV व 11 kV मीटरिंग व प्रोटेक्शन इन्स्ट्रुमेंट ट्रान्सफॉर्मर',
    severity: 'critical',
    severityLabel: 'उच्च व्होल्टेज धोका — CT सेकंडरी कधीही ओपन ठेवू नका',
    keywords: [
      'pt', 'पीटी', 'pt fuse', 'potential transformer', 'ct', 'सीटी', 'current transformer', 'ct open', 'मीटर रीडिंग नाही', 'व्होल्टेज शून्य', 'meter blank', 'unbalance voltage'
    ],
    summary:
      'PT फ्यूज उडाल्यास व्होल्टेज रीडिंग शून्य/कमी दिसते आणि एनर्जी मीटरिंग व डिरेक्शनल/अंडर-व्होल्टेज रिले चुकतात; तर CT सेकंडरी ओपन झाल्यास अत्यंत धोकादायक उच्च व्होल्टेज तयार होऊन CT जळू शकतो.',
    causes: [
      '33 kV किंवा 11 kV PT च्या HV किंवा LV सेकंडरीमधील फ्यूज/MCB उडणे किंवा PT वाइंडिंग शॉर्ट होणे.',
      '33 kV PT GOD स्विच अर्धवट लागलेला असणे किंवा कॉन्टॅक्ट सैल असणे.',
      'CT जंक्शन बॉक्स / टेस्ट टर्मिनल ब्लॉक (TTB) मधील शॉर्टिंग लिंक किंवा स्क्रू सैल होणे.',
      'CT मध्ये ओलावा शिरून तेल/इन्सुलेशन खराब होणे (असामान्य आवाज किंवा तेल गळती).'
    ],
    steps: [
      'PT फॉल्टसाठी: पॅनेलवरील R-Y, Y-B, B-R व R-N, Y-N, B-N सेकंडरी व्होल्टेज (सामान्य 110 V L-L / 63.5 V L-N) मल्टीमीटरने मोजा.',
      'एखादा फेज शून्य असल्यास PT सेकंडरी MCB/फ्यूज तपासा; फ्यूज बदलूनही पुन्हा उडत असल्यास सेकंडरी वायरिंगमध्ये शॉर्ट सर्किट किंवा HV बाजूचा PT फ्यूज/वाइंडिंग तपासा.',
      'CT फॉल्टसाठी: अँपिअर मीटर एका फेजवर 0 A दाखवत असल्यास किंवा यार्डमधील CT मधून गुंगण्याचा/आर्किंगचा आवाज येत असल्यास तात्काळ तो बे बंद (de-energize) करा.',
      'TTB (Test Terminal Block) मध्ये कधीही मीटर काढताना आधी CT शॉर्टिंग लिंक लावूनच कनेक्शन उघडा.',
      'PT/CT फॉल्ट दुरुस्त होईपर्यंत त्या दिवसाच्या दैनिक लॉस रीडिंगवर परिणाम झाल्याची नोंद शेऱ्यात करून ठेवा.'
    ],
    safetyNote:
      'जीवघेणा धोका: चालू (energized) लाईनवरील CT चे सेकंडरी सर्किट कधीही ओपन करू नका! ओपन CT सेकंडरीवर हजारो व्होल्ट्स तयार होऊन CT स्फोट किंवा शॉक लागू शकतो.',
    sartodiNotes: (sub) => [
      `सरतोडी उपकेंद्रात एकूण ${sub.nameplates.cts.length} CT सेट्स व ${sub.nameplates.pts.length} PT सेट्स नोंदणीकृत आहेत.`,
      `33 kV PT GOD सध्याची स्थिती: ${sub.switches.pt33GodClosed ? 'CLOSED (ON)' : 'OPEN (OFF)'}`
    ],
    followUps: [
      { label: 'लॉस जास्त / निगेटिव्ह निदान', query: 'सबस्टेशन लॉस जास्त किंवा निगेटिव्ह येत आहे' },
      { label: 'नेमप्लेट रजिस्टर उघडा', navigateTo: 'equipment' }
    ]
  },
  {
    id: 'dfccil_cubicle',
    category: 'dfccil_loss',
    title: '11 kV DFCCIL एक्सप्रेस फीडर — UG केबल व मीटरिंग क्युबिकल निदान',
    subtitle: 'Bay 204 · Line Iso → LA → Post-LA Cable Iso → 11 kV UG Cable → Metering Cubicle',
    severity: 'warning',
    severityLabel: 'रेल्वे एक्स्प्रेस फीडर — सेक्शन वाईज आयसोलेशन',
    keywords: [
      'dfccil', 'dfcc', 'डीएफसीसीआयएल', 'रेल्वे', 'railway', 'express', '204', 'cubicle', 'क्युबिकल', 'metering cubicle', 'ug cable', 'केबल', 'cable fault'
    ],
    summary:
      'Bay 204 (11 kV DFCCIL एक्सप्रेस फीडर) वर LA नंतर अतिरिक्त केबल आयसोलेटर, 11 kV अंडरग्राउंड केबल आणि 11 kV मीटरिंग क्युबिकल आहे. फॉल्ट यार्डात आहे, UG केबलमध्ये आहे की क्युबिकल/ग्राहक बाजूला आहे हे स्टेप-बाय-स्टेप वेगळे करता येते.',
    causes: [
      '11 kV UG केबलचे एंड-टर्मिनेशन (heat-shrink kit) ट्रॅकिंग होऊन पंक्चर होणे किंवा केबलमध्ये ओलावा शिरणे.',
      '11 kV मीटरिंग क्युबिकलमधील CT/PT युनिट (combined CT-PT) फेल होणे किंवा बुशिंग फ्लॅशओव्हर.',
      'पोस्ट-LA केबल आयसोलेटर कॉन्टॅक्ट सैल होऊन स्पार्किंग होणे.',
      'DFCCIL रेल्वे बाजूकडील अंतर्गत फॉल्टमुळे आपल्या Bay 204 वर O/C किंवा E/F ट्रिपिंग येणे.'
    ],
    steps: [
      'Bay 204 ट्रिप झाल्यावर रिले फ्लॅग (O/C की E/F, फेज व करंट) नोंदवा आणि यार्डातील VCB, Pre-LA Line Isolator, LA व Post-LA Cable Isolator यांची पाहणी करा.',
      'फॉल्ट वेगळा करण्यासाठी: VCB OPEN करून Post-LA Cable Isolator उघडा — यामुळे यार्ड बाजू आणि UG केबल + मीटरिंग क्युबिकल पूर्णपणे वेगळे होतात.',
      '5 kV Insulation Tester (Megger) ने 11 kV UG केबलची फेज-टू-अर्थ (R-E, Y-E, B-E) व फेज-टू-फेज (R-Y, Y-B, B-R) इन्सुलेशन रेझिस्टन्स तपासा (सामान्यतः > 100 MΩ असावा).',
      'मीटरिंग क्युबिकलच्या दरवाजावरील सील/निरीक्षण काचेतून धूर, जळका वास, तेल गळती किंवा मीटर डिस्प्ले त्रुटी तपासा (सील उघडताना टेस्टिंग/DFCCIL प्रतिनिधी उपस्थित ठेवा).',
      'रेल्वे नियंत्रण कक्षाशी समन्वय साधून ग्राहक बाजूचा ब्रेकर ओपन करूनच केबल व क्युबिकलची चाचणी घ्या.'
    ],
    safetyNote:
      '11 kV अंडरग्राउंड केबलमध्ये चार्ज (capacitive charge) साठून राहतो — मेगर टेस्ट करण्यापूर्वी आणि नंतर केबलचे तिन्ही कोअर व्यवस्थित अर्थिंग करून डिस्चार्ज करा.',
    sartodiNotes: (sub) => {
      const ct204 = sub.nameplates.cts.find((c) => c.id === 'ct_204');
      return [
        `Bay 204 CT: ${ct204?.connectedRatio || '200 / 5 A'} (MF: ${ct204?.mf || '40'}) | मीटर: M32450003452`,
        'SLD पथ: 11 kV Bus → VCB → CT → Line Iso → LA → Cable Iso → 11 kV UG Cable → 11 kV Metering Cubicle.'
      ];
    },
    followUps: [
      { label: 'SLD वर Bay 204 पहा', navigateTo: 'sld' },
      { label: '11 kV फीडर O/C-E/F निदान', query: '11 kV फीडर O/C E/F ट्रिप' },
      { label: 'बिघाड नोंदवा', navigateTo: 'faults' }
    ]
  },
  {
    id: 'substation_loss',
    category: 'dfccil_loss',
    title: 'सबस्टेशन लॉस जास्त (> 2%) किंवा निगेटिव्ह (-%) येण्याचे निदान',
    subtitle: 'दैनिक व मासिक एनर्जी बॅलन्स ऑडिट (33 kV Incomer vs 11 kV Outgoing)',
    severity: 'warning',
    severityLabel: 'मीटरिंग, MF व CT-PT तपासणी आवश्यक',
    keywords: [
      'loss', 'लॉस', 'negative', 'निगेटिव्ह', 'जास्त लॉस', 'high loss', 'mf', 'multiplying factor', 'meter error', 'एनर्जी', 'energy balance', 'kwh'
    ],
    summary:
      'आदर्श 33/11 kV उपकेंद्र लॉस ~0.5% ते 1.5% दरम्यान असतो. लॉस निगेटिव्ह (-%) येणे किंवा अचानक 2.5% पेक्षा जास्त जाणे हे जवळजवळ नेहमीच मीटरिंग, MF, PT फ्यूज किंवा CT पोलॅरिटीतील त्रुटी दर्शवते.',
    causes: [
      'एखाद्या मीटरचा Multiplying Factor (MF) चुकीचा नोंदला जाणे किंवा CT टॅप बदलल्यानंतर MF अपडेट न करणे.',
      '33 kV इनकमर किंवा HV/LV मीटरचा एक PT फेज फ्यूज उडाल्याने इनपुट युनिट्स कमी नोंद होणे (ज्यामुळे लॉस निगेटिव्ह येतो!).',
      'एखाद्या आउटगोइंग फीडर मीटरचा CT सेकंडरी फेज उलटा/ओपन असणे किंवा मीटर हँग होणे (ज्यामुळे लॉस अचानक जास्त दिसतो).',
      '63 kVA Station Transformer (SST) किंवा बायपास अवस्थेतील फीडर रीडिंग चुकणे, किंवा रीडिंग घेण्याच्या वेळेत मोठा फरक असणे.'
    ],
    steps: [
      'प्रथम सर्व १० मीटर्सचे MF तपासा: 33kV Inc (600), HV1 (900), LV1 (80), HV2 (600), LV2 (60), Saphala/DFCC/Pargaon/Navghar (प्रत्येकी 40), SST (10).',
      'त्या दिवसाचे तिन्ही बॅलन्स वेगवेगळे तपासा: (अ) 33 kV Incomer vs (HV1 + HV2), (ब) HV1 vs LV1 आणि HV2 vs LV2, (क) (LV1 + LV2) vs सर्व 11 kV आउटगोइंग + SST — ज्या टप्प्यात मोठा फरक दिसेल त्याच मीटरमध्ये दोष आहे!',
      'संशयित मीटरच्या डिस्प्लेवर तिन्ही फेजचे व्होल्टेज (VR, VY, VB ≈ 63.5 V), करंट (IR, IY, IB) व पॉवर फॅक्टर (PF +ve असावा) तपासा.',
      'कोणत्याही फेजवर व्होल्टेज शून्य किंवा करंट निगेटिव्ह/शून्य दिसल्यास तात्काळ टेस्टिंग विभागाकडे PT/CT तपासणीची नोंद पाठवा.',
      'बायपास स्विच वापरला असल्यास दोन्ही फीडर्सच्या एकत्रित युनिट्सची योग्य विभागणी नोंदवली आहे का तपासा.'
    ],
    sartodiNotes: (sub) => {
      const latestLoss = [...sub.lossHistory].sort((a, b) => (b.year * 12 + b.monthIdx) - (a.year * 12 + a.monthIdx))[0];
      const scannedDays = scanDailyLossHistory(sub);
      const abnormalDays = scannedDays.filter((d) => d.status === 'critical' || d.status === 'warn');
      const out: string[] = [];
      if (abnormalDays.length > 0) {
        const top = abnormalDays[0];
        const rep = diagnoseDailyLossDate(sub, top.date);
        out.push(
          `ताजा दैनिक लॉस फरक (${top.dateFormatted}${top.overallLossPct !== null ? ` · ${top.overallLossPct.toFixed(2)}%` : ''}): ${rep.overallVerdict}`
        );
        if (abnormalDays.length > 1) {
          out.push(
            `एकूण ${abnormalDays.length} दिवसांमध्ये दैनिक लॉस फरक आढळला — सविस्तर १०-मीटर टप्प्यानुसार निदानासाठी वरचा "लॉस निदान" टॅब उघडा.`
          );
        }
      } else if (scannedDays.length > 0) {
        const latestDay = scannedDays[0];
        out.push(
          `ताजा दैनिक लॉस (${latestDay.dateFormatted}): ${latestDay.overallLossPct !== null ? `${latestDay.overallLossPct.toFixed(2)}%` : 'अपूर्ण'} — सामान्य मर्यादेत.`
        );
      }
      if (latestLoss) {
        out.push(
          `ताजा मासिक लॉस (${latestLoss.month} ${latestLoss.year}): ${latestLoss.lossPct.toFixed(3)}% (Incomer: ${latestLoss.incomerKwh.toLocaleString('en-IN')} kWh | Outgoing: ${latestLoss.outgoingKwh.toLocaleString('en-IN')} kWh)`
        );
      }
      return out;
    },
    followUps: [
      { label: 'दैनिक लॉस कॅल्क्युलेटर उघडा', navigateTo: 'dlosses' },
      { label: 'PT फ्यूज / CT तपासणी', query: 'PT fuse blown CT open circuit' },
      { label: 'मासिक ॲनालिटिक्स पहा', navigateTo: 'analytics' }
    ]
  },
  {
    id: 'voltage_capacitor',
    category: 'dfccil_loss',
    title: '11 kV / 33 kV व्होल्टेज कमी-जास्त व कॅपॅसिटर बँक निदान',
    subtitle: 'OLTC टॅप नियमन व पॉवर फॅक्टर सुधारणा',
    severity: 'info',
    severityLabel: 'व्होल्टेज नियंत्रण व कॅपॅसिटर तपासणी',
    keywords: [
      'voltage', 'व्होल्टेज', 'low voltage', 'high voltage', 'कमी व्होल्टेज', 'जास्त व्होल्टेज', 'capacitor', 'कॅपॅसिटर', 'pf', 'power factor', 'पॉवर फॅक्टर'
    ],
    summary:
      '11 kV बस व्होल्टेज 10.5 kV पेक्षा कमी किंवा 11.8 kV पेक्षा जास्त जात असल्यास OLTC टॅप पोझिशन आणि 11 kV कॅपॅसिटर बँक स्विचिंग योग्यरित्या वापरून व्होल्टेज स्थिर ठेवता येते.',
    causes: [
      '33 kV इनकमिंग व्होल्टेज सोर्सकडूनच कमी (< 30.5 kV) किंवा जास्त (> 34.2 kV) येणे.',
      'पीक लोडच्या वेळी कॅपॅसिटर बँक बंद असणे (कमी व्होल्टेज) किंवा रात्रीच्या कमी लोडवर कॅपॅसिटर बँक चालू राहणे (जास्त व्होल्टेज!).',
      'OLTC टॅप पोझिशन लोडनुसार अ‍ॅडजस्ट न केलेली असणे.',
      'कॅपॅसिटर बँक फ्यूज/कॅन फेल झाल्यामुळे अनबॅलन्स करंट प्रोटेक्शन (UNB) ट्रिप होणे.'
    ],
    steps: [
      '33 kV व 11 kV दोन्ही व्होल्टेजची तुलना करा (सामान्य मर्यादा: 33 kV = 31.0–34.0 kV; 11 kV = 10.5–11.6 kV).',
      '11 kV व्होल्टेज कमी असल्यास प्रथम कॅपॅसिटर बँक ON करा; तरीही कमी राहिल्यास दोन्ही Power T/F चा OLTC टॅप एकाच वेळी १-१ पायरीने समान वाढवा.',
      'रात्री लोड कमी असताना 11 kV व्होल्टेज 11.7 kV पेक्षा जास्त जात असल्यास प्रथम कॅपॅसिटर बँक OFF करा.',
      'कॅपॅसिटर बँक ट्रिप झाली असल्यास पुन्हा चालू करण्यापूर्वी किमान 5 मिनिटे डिस्चार्ज वेळ थांबा आणि कोणताही कॅपॅसिटर कॅन फुगलेला (bulged) किंवा तेल गळलेला नाही याची खात्री करा.'
    ],
    safetyNote:
      'कॅपॅसिटर बँक बंद केल्यानंतर लगेच 5 मिनिटांच्या आत पुन्हा ON करू नका — अंतर्गत साठलेल्या चार्जमुळे मोठा ओव्हरव्होल्टेज सर्ज तयार होतो.',
    sartodiNotes: (sub) => [
      `SLD कॅपॅसिटर स्थिती: Left Cap Bank = ${sub.switches.capLeftOn ? 'ON' : 'OFF'} | Right Cap Bank = ${sub.switches.capRightOn ? 'ON' : 'OFF'}.`
    ],
    followUps: [
      { label: 'OLTC टॅप चेंजर निदान', query: 'OLTC आणि PRV फॉल्ट' },
      { label: 'SLD उघडा', navigateTo: 'sld' },
      { label: 'Min-Max व्होल्टेज पहा', navigateTo: 'mmreport' }
    ]
  }
];

function buildLiveAuditResponse(sub: SubstationRecord): DiagnosticResponse {
  const openFaults = sub.faults.filter(
    (f) => !/पूर्ण|resolved|closed|ok|दुरुस्त/i.test(f.status || '')
  );
  const recentTrips = sub.trips.slice(0, 5);
  const latestBat = sub.battery[0];
  const latestLoss = [...sub.lossHistory].sort(
    (a, b) => b.year * 12 + b.monthIdx - (a.year * 12 + a.monthIdx)
  )[0];

  const activeBypasses = Object.entries(sub.switches)
    .filter(([k, v]) => k.startsWith('byp_') && v)
    .map(([k]) => k.replace('byp_', 'Bay ').replace('_', '↔'));

  const findings: string[] = [];
  const actions: string[] = [];
  let severity: DiagnosticSeverity = 'info';

  if (openFaults.length > 0) {
    severity = 'critical';
    findings.push(
      `प्रलंबित बिघाड (${openFaults.length}): ${openFaults
        .slice(0, 3)
        .map((f) => `${f.equip} (${f.bay}) — ${f.fault}`)
        .join(' | ')}`
    );
    actions.push('बिघाड रजिस्टरमधील प्रलंबित फॉल्ट्सची प्राथमिकता ठरवून दुरुस्ती/पार्ट मागणी पूर्ण करा.');
  } else {
    findings.push('बिघाड रजिस्टर: सध्या कोणताही प्रलंबित (Pending) उपकरण बिघाड नोंद नाही.');
  }

  if (activeBypasses.length > 0) {
    if (severity === 'info') severity = 'warning';
    findings.push(`SLD बायपास सक्रिय: ${activeBypasses.join(', ')} सध्या बायपासवर आहेत.`);
    actions.push('बायपास केलेल्या बेचा मुख्य VCB दुरुस्त करून लवकरात लवकर सामान्य सप्लायवर घ्या.');
  }

  if (!sub.switches.pt33GodClosed) {
    severity = 'warning';
    findings.push('33 kV PT GOD स्विच OPEN दाखवत आहे — 33 kV मीटरिंग व व्होल्टेज तपासणी करा.');
    actions.push('SLD वर 33 kV PT GOD स्थिती प्रत्यक्ष यार्डाशी जुळवून घ्या.');
  }

  if (latestBat) {
    const numV = parseFloat((latestBat.dcVolt || '').replace(/[^0-9.]/g, ''));
    const lowCells = (latestBat.cells || []).filter((c) => {
      const sg = parseFloat(c.spGr || '');
      return !Number.isNaN(sg) && sg > 0 && sg < 1185;
    });
    if ((!Number.isNaN(numV) && numV > 0 && numV < 29.5) || lowCells.length > 0) {
      severity = 'warning';
      findings.push(
        `DC बॅटरी सतर्कता (${latestBat.date}): व्होल्टेज ${latestBat.dcVolt}${lowCells.length > 0 ? `, ${lowCells.length} सेल्सची Sp.Gr < 1185` : ''}.`
      );
      actions.push('बॅटरी चार्जर Boost मोड व कमी Sp.Gr असलेल्या सेल्सची तपासणी करा.');
    } else {
      findings.push(`DC बॅटरी स्थिती (${latestBat.date}): ${latestBat.dcVolt} (${latestBat.charger}) — सामान्य.`);
    }
  }

  if (latestLoss) {
    if (latestLoss.lossPct < 0 || latestLoss.lossPct > 2.0) {
      if (severity === 'info') severity = 'warning';
      findings.push(
        `लॉस सतर्कता (${latestLoss.month} ${latestLoss.year}): ${latestLoss.lossPct.toFixed(3)}% — सामान्य मर्यादेबाहेर (0.5%–1.5%).`
      );
      actions.push('दैनिक लॉस कॅल्क्युलेटरमध्ये HV-LV व 11 kV मीटर्सचा बॅलन्स आणि MF तपासा.');
    } else {
      findings.push(
        `ताजा मासिक लॉस (${latestLoss.month} ${latestLoss.year}): ${latestLoss.lossPct.toFixed(3)}% — उत्तम मर्यादेत.`
      );
    }
  }

  if (recentTrips.length > 0) {
    const latestTrip = recentTrips[0];
    findings.push(
      `ताजी ट्रिपिंग नोंद: ${latestTrip.feeder} (${latestTrip.date}, ${latestTrip.offTime}–${latestTrip.onTime}, रिले: ${latestTrip.relay}).`
    );
    actions.push('एकाच फीडरवर वारंवार समान रिले फ्लॅग येत असल्यास त्या सेक्शनचे पेट्रोलिंग व ट्री-कटिंग नियोजन करा.');
  }

  if (actions.length === 0) {
    actions.push('सर्व प्रमुख प्रणाली सामान्य आहेत. नियमित शिफ्ट तपासणी (OTI/WTI, MOG, 30V DC, 11 kV व्होल्टेज) सुरू ठेवा.');
  }

  return {
    id: `live_${Date.now()}`,
    title: `${sub.name} — लाइव्ह आरोग्य व फॉल्ट स्कॅन`,
    subtitle: `कोड ${sub.code} · थेट पोर्टल नोंदींवर आधारित विश्लेषण`,
    severity,
    severityLabel:
      severity === 'critical'
        ? 'प्रलंबित बिघाड आढळले'
        : severity === 'warning'
        ? 'काही बाबींवर लक्ष आवश्यक'
        : 'उपकेंद्र सामान्य स्थितीत',
    category: 'live',
    summary:
      'तुमच्या पोर्टलमधील ताजे बिघाड रजिस्टर, ट्रिपिंग लॉग्स, SLD स्विच स्थिती, 30V DC बॅटरी नोंदी आणि मासिक लॉस डेटा एकत्रित तपासला आहे.',
    causes: findings,
    steps: actions,
    sartodiContext: [
      `नोंदणीकृत ट्रिपिंग्ज: ${sub.trips.length} | बिघाड नोंदी: ${sub.faults.length} | नेमप्लेट उपकरणे: ${
        sub.nameplates.transformers.length +
        sub.nameplates.cts.length +
        sub.nameplates.pts.length +
        sub.nameplates.vcbs.length +
        sub.nameplates.aux.length
      }`,
      `SLD कॅपॅसिटर: Left ${sub.switches.capLeftOn ? 'ON' : 'OFF'} · Right ${sub.switches.capRightOn ? 'ON' : 'OFF'} · G.O. Bus Coupler ${sub.switches.goCouplerClosed ? 'CLOSED' : 'OPEN'}`
    ],
    followUps: [
      { label: 'सर्वाधिक ट्रिप होणारा फीडर', query: 'सर्वाधिक ट्रिप होणारा फीडर कोणता' },
      { label: 'बिघाड रजिस्टर उघडा', navigateTo: 'faults' },
      { label: 'SLD उघडा', navigateTo: 'sld' },
      { label: 'दैनिक लॉस पहा', navigateTo: 'dlosses' }
    ]
  };
}

function buildTopTrippingFeederResponse(sub: SubstationRecord): DiagnosticResponse {
  const agg: Record<string, { tp: number; ht: number; bd: number; total: number; dur: number }> = {};
  sub.monthlySummary.forEach((row) => {
    if (!row.feeder || /TOTAL H\.V\.|POWER T\/F/i.test(row.feeder)) return;
    if (!agg[row.feeder]) agg[row.feeder] = { tp: 0, ht: 0, bd: 0, total: 0, dur: 0 };
    agg[row.feeder].tp += row.tp || 0;
    agg[row.feeder].ht += row.ht || 0;
    agg[row.feeder].bd += row.bd || 0;
    agg[row.feeder].total += row.totalTripping || 0;
    agg[row.feeder].dur += row.durationMin || 0;
  });

  const ranked = Object.entries(agg).sort((a, b) => b[1].total - a[1].total);
  const top = ranked[0];

  return {
    id: `top_feeder_${Date.now()}`,
    title: 'फीडरनिहाय सर्वाधिक ट्रिपिंग व बिघाड विश्लेषण',
    subtitle: `ऐतिहासिक ${sub.monthlySummary.length} मासिक नोंदींवरून काढलेला अहवाल`,
    severity: 'warning',
    severityLabel: top ? `अग्रक्रमाने तपासा: ${top[0]}` : 'माहिती उपलब्ध नाही',
    category: 'live',
    summary: top
      ? `ऐतिहासिक नोंदींनुसार ${top[0]} वर सर्वाधिक एकूण ${top[1].total} ट्रिपिंग्ज (TP: ${top[1].tp}, HT: ${top[1].ht}, BD: ${top[1].bd}) नोंदवल्या गेल्या आहेत.`
      : 'मासिक ट्रिपिंग डेटा उपलब्ध नाही.',
    causes: ranked.slice(0, 5).map(
      ([name, s], idx) =>
        `${idx + 1}. ${name}: एकूण ${s.total} ट्रिपिंग्ज (TP: ${s.tp} · HT: ${s.ht} · BD: ${s.bd} · कालावधी: ${Math.round(s.dur / 60)} तास)`
    ),
    steps: [
      'सर्वाधिक TP (Transient/Tripping) असलेल्या फीडरवर मान्सूनपूर्व ट्री-कटिंग, बर्ड गार्ड आणि लूज जम्पर दुरुस्ती प्राधान्याने करा.',
      'ज्या फीडरवर BD (Breakdown) जास्त आहेत तिथे कमकुवत पिन/डिस्क इन्सुलेटर व DTC वरील D.O. फ्यूज/LA चे थर्मल ऑडिट करा.',
      'त्या फीडरच्या VCB व रिले टाइमिंगची (O/C व E/F सेटिंग) चाचणी टेस्टिंग विभागाकडून करून घ्या.'
    ],
    followUps: [
      { label: '11 kV फीडर O/C-E/F निदान', query: '11 kV फीडर O/C E/F ट्रिप' },
      { label: 'मासिक ॲनालिटिक्स उघडा', navigateTo: 'analytics' },
      { label: 'ट्रिपिंग रजिस्टर पहा', navigateTo: 'tripping' }
    ]
  };
}

function buildEquipmentLookupResponse(sub: SubstationRecord, q: string): DiagnosticResponse | null {
  const lower = q.toLowerCase();
  const isSpecQuery =
    /(नेमप्लेट|nameplate|spec|ratio|रेशो|serial|सिरियल|make|मेक|details|तपशील|mf|किती|capacity)/.test(lower);
  if (!isSpecQuery) return null;

  const matches: string[] = [];
  sub.nameplates.transformers.forEach((t) => {
    if (
      lower.includes(t.id) ||
      lower.includes('tf1') && t.id === 'tf_1' ||
      lower.includes('tf-1') && t.id === 'tf_1' ||
      lower.includes('tf 1') && t.id === 'tf_1' ||
      lower.includes('tf2') && t.id === 'tf_2' ||
      lower.includes('tf-2') && t.id === 'tf_2' ||
      lower.includes('tf 2') && t.id === 'tf_2' ||
      lower.includes('dtc') && t.id === 'tf_dtc' ||
      lower.includes('63') && t.id === 'tf_dtc' ||
      lower.includes('station') && t.id === 'tf_dtc' ||
      lower.includes('ट्रान्सफॉर्मर')
    ) {
      matches.push(
        `${t.name}: Make ${t.make}, S/N ${t.serialNo} (${t.year}), ${t.capacity}, ${t.voltageRatio}, ${t.ratedCurrent}, Z=${t.impedance}, ${t.vectorGroup}, OLTC: ${t.tapChanger}`
      );
    }
  });

  sub.nameplates.cts.forEach((c) => {
    if (
      lower.includes(c.id) ||
      (lower.includes('205') || lower.includes('सफाळा') || lower.includes('saphala')) && c.id === 'ct_205' ||
      (lower.includes('204') || lower.includes('dfcc')) && c.id === 'ct_204' ||
      (lower.includes('203') || lower.includes('नवघर') || lower.includes('navghar')) && c.id === 'ct_203' ||
      (lower.includes('201') || lower.includes('पारगाव') || lower.includes('pargaon')) && c.id === 'ct_201' ||
      (lower.includes('33') || lower.includes('incomer') || lower.includes('इनकमर')) && c.id === 'ct_33main'
    ) {
      matches.push(
        `${c.name} (${c.bay}): Connected Ratio ${c.connectedRatio}, MF = ${c.mf}, STC ${c.stc}, स्थिती: ${c.status}`
      );
    }
  });

  if (matches.length === 0) return null;

  return {
    id: `spec_${Date.now()}`,
    title: 'सरतोडी उपकेंद्र उपकरण नेमप्लेट तपशील',
    subtitle: 'अधिकृत उपकरण मास्टर रजिस्टरमधून थेट माहिती',
    severity: 'info',
    severityLabel: `${matches.length} जुळणारी उपकरणे सापडली`,
    category: 'live',
    summary: 'तुमच्या प्रश्नाशी जुळणाऱ्या उपकरणांचा अधिकृत नेमप्लेट तपशील खालीलप्रमाणे आहे:',
    causes: matches,
    steps: [
      'संपूर्ण फेजनिहाय (R/Y/B) सिरियल नंबर, कोअर क्लास किंवा एडिट करण्यासाठी उपकरण मास्टर रजिस्टर उघडा.'
    ],
    followUps: [
      { label: 'उपकरण मास्टर उघडा', navigateTo: 'equipment' },
      { label: 'SLD उघडा', navigateTo: 'sld' }
    ]
  };
}

export function diagnoseSubstationQuery(
  rawQuery: string,
  sub: SubstationRecord
): DiagnosticResponse {
  const query = rawQuery.trim();
  const lower = query.toLowerCase();

  // 1. Live Substation Health Scan intent
  if (
    /(लाइव्ह|live|सद्यस्थिती|स्कॅन|scan|आरोग्य|health|pending|प्रलंबित|आजचे|status|सध्याचे)/.test(
      lower
    )
  ) {
    return buildLiveAuditResponse(sub);
  }

  // 2. Most tripping / worst feeder analytics intent
  if (
    /(सर्वाधिक|जास्त ट्रिप|most trip|worst|top feeder|कोणता फीडर|कोणत्या फीडरवर)/.test(
      lower
    )
  ) {
    return buildTopTrippingFeederResponse(sub);
  }

  // 3. Direct Equipment Nameplate / Ratio lookup
  const equipRes = buildEquipmentLookupResponse(sub, query);
  if (equipRes) return equipRes;

  // 4. Score all knowledge entries by keyword match
  let bestEntry: KnowledgeEntry | null = null;
  let bestScore = 0;

  for (const entry of KNOWLEDGE_BASE) {
    let score = 0;
    for (const kw of entry.keywords) {
      const k = kw.toLowerCase();
      if (lower.includes(k)) {
        // Longer, more specific keywords carry higher weight
        score += k.length >= 6 ? 4 : k.length >= 3 ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  if (bestEntry && bestScore > 0) {
    return {
      id: `${bestEntry.id}_${Date.now()}`,
      title: bestEntry.title,
      subtitle: bestEntry.subtitle,
      severity: bestEntry.severity,
      severityLabel: bestEntry.severityLabel,
      category: bestEntry.category,
      summary: bestEntry.summary,
      causes: bestEntry.causes,
      steps: bestEntry.steps,
      safetyNote: bestEntry.safetyNote,
      sartodiContext: bestEntry.sartodiNotes ? bestEntry.sartodiNotes(sub) : undefined,
      followUps: bestEntry.followUps
    };
  }

  // 5. Guided fallback when query is general or unrecognized
  return {
    id: `guide_${Date.now()}`,
    title: 'फॉल्ट प्रकार निवडा — मार्गदर्शित निदान',
    subtitle: 'अचूक निदानासाठी रिले फ्लॅग, बे किंवा लक्षण लिहा',
    severity: 'info',
    severityLabel: 'त्वरित विषय निवडा',
    category: 'live',
    summary:
      'तुम्ही दिलेला तपशील थेट एकाच फॉल्टशी जुळला नाही. अचूक Step-by-Step निदानासाठी खालीलपैकी संबंधित लक्षण निवडा किंवा रिलेचे नाव (उदा. "Buchholz", "O/C R-Phase", "VCB Close होत नाही", "30V DC Earth Fault", "DFCCIL Cable") टाइप करा.',
    causes: [
      'ट्रान्सफॉर्मर समस्या: Buchholz, OTI/WTI तापमान, PRV, OLTC, 87T Differential, 86 Master Trip',
      'फीडर व स्विचगियर: 11 kV O/C–E/F ट्रिप, 33 kV इनकमर फेल, VCB Spring/Close, TCS (95), आयसोलेटर/LA',
      'मीटरिंग व DC: 30V DC बॅटरी/अर्थ फॉल्ट, PT फ्यूज, CT ओपन सर्किट, DFCCIL केबल/क्युबिकल, निगेटिव्ह लॉस'
    ],
    steps: [
      'खालील बटनांपैकी एकावर क्लिक करून थेट निदान सुरू करा किंवा "लाइव्ह स्कॅन" ने संपूर्ण उपकेंद्राची स्थिती पहा.'
    ],
    followUps: [
      { label: 'उपकेंद्र लाइव्ह आरोग्य स्कॅन', query: 'उपकेंद्राची लाइव्ह सद्यस्थिती स्कॅन करा' },
      { label: 'Buchholz / 87T ट्रिप', query: 'बुकोल्झ रिले ट्रिप झाले' },
      { label: '11 kV फीडर O/C-E/F', query: '11 kV फीडर O/C E/F ट्रिप' },
      { label: 'VCB / Spring Charge', query: 'VCB close होत नाही spring charge' },
      { label: '30V DC बॅटरी / अर्थ फॉल्ट', query: 'DC बॅटरी व्होल्टेज कमी अर्थ फॉल्ट' }
    ]
  };
}

export function formatDiagnosticForShare(res: DiagnosticResponse, subName: string): string {
  const lines: string[] = [
    `⚡ *${subName} — फॉल्ट निदान चेकलिस्ट*`,
    `*विषय:* ${res.title}`,
    `*स्थिती:* ${res.severityLabel}`,
    '',
    `*संभाव्य कारणे:*`,
    ...res.causes.map((c, i) => `${i + 1}. ${c}`),
    '',
    `*तपासणी पायऱ्या:*`,
    ...res.steps.map((s, i) => `☐ ${i + 1}. ${s}`)
  ];
  if (res.safetyNote) {
    lines.push('', `⚠️ *सुरक्षा सूचना:* ${res.safetyNote}`);
  }
  return lines.join('\n');
}
