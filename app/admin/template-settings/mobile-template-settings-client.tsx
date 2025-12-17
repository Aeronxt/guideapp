'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, 
  Save, 
  Loader2,
  ShoppingBag,
  Truck,
  MessageSquare,
  Share2,
  Plus,
  X,
  Trash2,
  Edit,
  Globe,
  Package,
  Image as ImageIcon
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useBottomNav } from '@/contexts/BottomNavContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Textarea } from '@/app/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import Image from 'next/image';
import { CreateWebsiteModal } from '@/app/components/website/CreateWebsiteModal';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';

// Countries data
const COUNTRIES = [
  { "name": "Afghanistan", "code": "AF" },
  { "name": "Åland Islands", "code": "AX" },
  { "name": "Albania", "code": "AL" },
  { "name": "Algeria", "code": "DZ" },
  { "name": "American Samoa", "code": "AS" },
  { "name": "AndorrA", "code": "AD" },
  { "name": "Angola", "code": "AO" },
  { "name": "Anguilla", "code": "AI" },
  { "name": "Antarctica", "code": "AQ" },
  { "name": "Antigua and Barbuda", "code": "AG" },
  { "name": "Argentina", "code": "AR" },
  { "name": "Armenia", "code": "AM" },
  { "name": "Aruba", "code": "AW" },
  { "name": "Australia", "code": "AU" },
  { "name": "Austria", "code": "AT" },
  { "name": "Azerbaijan", "code": "AZ" },
  { "name": "Bahamas", "code": "BS" },
  { "name": "Bahrain", "code": "BH" },
  { "name": "Bangladesh", "code": "BD" },
  { "name": "Barbados", "code": "BB" },
  { "name": "Belarus", "code": "BY" },
  { "name": "Belgium", "code": "BE" },
  { "name": "Belize", "code": "BZ" },
  { "name": "Benin", "code": "BJ" },
  { "name": "Bermuda", "code": "BM" },
  { "name": "Bhutan", "code": "BT" },
  { "name": "Bolivia", "code": "BO" },
  { "name": "Bosnia and Herzegovina", "code": "BA" },
  { "name": "Botswana", "code": "BW" },
  { "name": "Bouvet Island", "code": "BV" },
  { "name": "Brazil", "code": "BR" },
  { "name": "British Indian Ocean Territory", "code": "IO" },
  { "name": "Brunei Darussalam", "code": "BN" },
  { "name": "Bulgaria", "code": "BG" },
  { "name": "Burkina Faso", "code": "BF" },
  { "name": "Burundi", "code": "BI" },
  { "name": "Cambodia", "code": "KH" },
  { "name": "Cameroon", "code": "CM" },
  { "name": "Canada", "code": "CA" },
  { "name": "Cape Verde", "code": "CV" },
  { "name": "Cayman Islands", "code": "KY" },
  { "name": "Central African Republic", "code": "CF" },
  { "name": "Chad", "code": "TD" },
  { "name": "Chile", "code": "CL" },
  { "name": "China", "code": "CN" },
  { "name": "Christmas Island", "code": "CX" },
  { "name": "Cocos (Keeling) Islands", "code": "CC" },
  { "name": "Colombia", "code": "CO" },
  { "name": "Comoros", "code": "KM" },
  { "name": "Congo", "code": "CG" },
  { "name": "Congo, The Democratic Republic of the", "code": "CD" },
  { "name": "Cook Islands", "code": "CK" },
  { "name": "Costa Rica", "code": "CR" },
  { "name": "Cote D'Ivoire", "code": "CI" },
  { "name": "Croatia", "code": "HR" },
  { "name": "Cuba", "code": "CU" },
  { "name": "Cyprus", "code": "CY" },
  { "name": "Czech Republic", "code": "CZ" },
  { "name": "Denmark", "code": "DK" },
  { "name": "Djibouti", "code": "DJ" },
  { "name": "Dominica", "code": "DM" },
  { "name": "Dominican Republic", "code": "DO" },
  { "name": "Ecuador", "code": "EC" },
  { "name": "Egypt", "code": "EG" },
  { "name": "El Salvador", "code": "SV" },
  { "name": "Equatorial Guinea", "code": "GQ" },
  { "name": "Eritrea", "code": "ER" },
  { "name": "Estonia", "code": "EE" },
  { "name": "Ethiopia", "code": "ET" },
  { "name": "Falkland Islands (Malvinas)", "code": "FK" },
  { "name": "Faroe Islands", "code": "FO" },
  { "name": "Fiji", "code": "FJ" },
  { "name": "Finland", "code": "FI" },
  { "name": "France", "code": "FR" },
  { "name": "French Guiana", "code": "GF" },
  { "name": "French Polynesia", "code": "PF" },
  { "name": "French Southern Territories", "code": "TF" },
  { "name": "Gabon", "code": "GA" },
  { "name": "Gambia", "code": "GM" },
  { "name": "Georgia", "code": "GE" },
  { "name": "Germany", "code": "DE" },
  { "name": "Ghana", "code": "GH" },
  { "name": "Gibraltar", "code": "GI" },
  { "name": "Greece", "code": "GR" },
  { "name": "Greenland", "code": "GL" },
  { "name": "Grenada", "code": "GD" },
  { "name": "Guadeloupe", "code": "GP" },
  { "name": "Guam", "code": "GU" },
  { "name": "Guatemala", "code": "GT" },
  { "name": "Guernsey", "code": "GG" },
  { "name": "Guinea", "code": "GN" },
  { "name": "Guinea-Bissau", "code": "GW" },
  { "name": "Guyana", "code": "GY" },
  { "name": "Haiti", "code": "HT" },
  { "name": "Heard Island and Mcdonald Islands", "code": "HM" },
  { "name": "Holy See (Vatican City State)", "code": "VA" },
  { "name": "Honduras", "code": "HN" },
  { "name": "Hong Kong", "code": "HK" },
  { "name": "Hungary", "code": "HU" },
  { "name": "Iceland", "code": "IS" },
  { "name": "India", "code": "IN" },
  { "name": "Indonesia", "code": "ID" },
  { "name": "Iran, Islamic Republic Of", "code": "IR" },
  { "name": "Iraq", "code": "IQ" },
  { "name": "Ireland", "code": "IE" },
  { "name": "Isle of Man", "code": "IM" },
  { "name": "Israel", "code": "IL" },
  { "name": "Italy", "code": "IT" },
  { "name": "Jamaica", "code": "JM" },
  { "name": "Japan", "code": "JP" },
  { "name": "Jersey", "code": "JE" },
  { "name": "Jordan", "code": "JO" },
  { "name": "Kazakhstan", "code": "KZ" },
  { "name": "Kenya", "code": "KE" },
  { "name": "Kiribati", "code": "KI" },
  { "name": "Korea, Democratic People'S Republic of", "code": "KP" },
  { "name": "Korea, Republic of", "code": "KR" },
  { "name": "Kuwait", "code": "KW" },
  { "name": "Kyrgyzstan", "code": "KG" },
  { "name": "Lao People'S Democratic Republic", "code": "LA" },
  { "name": "Latvia", "code": "LV" },
  { "name": "Lebanon", "code": "LB" },
  { "name": "Lesotho", "code": "LS" },
  { "name": "Liberia", "code": "LR" },
  { "name": "Libyan Arab Jamahiriya", "code": "LY" },
  { "name": "Liechtenstein", "code": "LI" },
  { "name": "Lithuania", "code": "LT" },
  { "name": "Luxembourg", "code": "LU" },
  { "name": "Macao", "code": "MO" },
  { "name": "Macedonia, The Former Yugoslav Republic of", "code": "MK" },
  { "name": "Madagascar", "code": "MG" },
  { "name": "Malawi", "code": "MW" },
  { "name": "Malaysia", "code": "MY" },
  { "name": "Maldives", "code": "MV" },
  { "name": "Mali", "code": "ML" },
  { "name": "Malta", "code": "MT" },
  { "name": "Marshall Islands", "code": "MH" },
  { "name": "Martinique", "code": "MQ" },
  { "name": "Mauritania", "code": "MR" },
  { "name": "Mauritius", "code": "MU" },
  { "name": "Mayotte", "code": "YT" },
  { "name": "Mexico", "code": "MX" },
  { "name": "Micronesia, Federated States of", "code": "FM" },
  { "name": "Moldova, Republic of", "code": "MD" },
  { "name": "Monaco", "code": "MC" },
  { "name": "Mongolia", "code": "MN" },
  { "name": "Montserrat", "code": "MS" },
  { "name": "Morocco", "code": "MA" },
  { "name": "Mozambique", "code": "MZ" },
  { "name": "Myanmar", "code": "MM" },
  { "name": "Namibia", "code": "NA" },
  { "name": "Nauru", "code": "NR" },
  { "name": "Nepal", "code": "NP" },
  { "name": "Netherlands", "code": "NL" },
  { "name": "Netherlands Antilles", "code": "AN" },
  { "name": "New Caledonia", "code": "NC" },
  { "name": "New Zealand", "code": "NZ" },
  { "name": "Nicaragua", "code": "NI" },
  { "name": "Niger", "code": "NE" },
  { "name": "Nigeria", "code": "NG" },
  { "name": "Niue", "code": "NU" },
  { "name": "Norfolk Island", "code": "NF" },
  { "name": "Northern Mariana Islands", "code": "MP" },
  { "name": "Norway", "code": "NO" },
  { "name": "Oman", "code": "OM" },
  { "name": "Pakistan", "code": "PK" },
  { "name": "Palau", "code": "PW" },
  { "name": "Palestinian Territory, Occupied", "code": "PS" },
  { "name": "Panama", "code": "PA" },
  { "name": "Papua New Guinea", "code": "PG" },
  { "name": "Paraguay", "code": "PY" },
  { "name": "Peru", "code": "PE" },
  { "name": "Philippines", "code": "PH" },
  { "name": "Pitcairn", "code": "PN" },
  { "name": "Poland", "code": "PL" },
  { "name": "Portugal", "code": "PT" },
  { "name": "Puerto Rico", "code": "PR" },
  { "name": "Qatar", "code": "QA" },
  { "name": "Reunion", "code": "RE" },
  { "name": "Romania", "code": "RO" },
  { "name": "Russian Federation", "code": "RU" },
  { "name": "RWANDA", "code": "RW" },
  { "name": "Saint Helena", "code": "SH" },
  { "name": "Saint Kitts and Nevis", "code": "KN" },
  { "name": "Saint Lucia", "code": "LC" },
  { "name": "Saint Pierre and Miquelon", "code": "PM" },
  { "name": "Saint Vincent and the Grenadines", "code": "VC" },
  { "name": "Samoa", "code": "WS" },
  { "name": "San Marino", "code": "SM" },
  { "name": "Sao Tome and Principe", "code": "ST" },
  { "name": "Saudi Arabia", "code": "SA" },
  { "name": "Senegal", "code": "SN" },
  { "name": "Serbia and Montenegro", "code": "CS" },
  { "name": "Seychelles", "code": "SC" },
  { "name": "Sierra Leone", "code": "SL" },
  { "name": "Singapore", "code": "SG" },
  { "name": "Slovakia", "code": "SK" },
  { "name": "Slovenia", "code": "SI" },
  { "name": "Solomon Islands", "code": "SB" },
  { "name": "Somalia", "code": "SO" },
  { "name": "South Africa", "code": "ZA" },
  { "name": "South Georgia and the South Sandwich Islands", "code": "GS" },
  { "name": "Spain", "code": "ES" },
  { "name": "Sri Lanka", "code": "LK" },
  { "name": "Sudan", "code": "SD" },
  { "name": "Suriname", "code": "SR" },
  { "name": "Svalbard and Jan Mayen", "code": "SJ" },
  { "name": "Swaziland", "code": "SZ" },
  { "name": "Sweden", "code": "SE" },
  { "name": "Switzerland", "code": "CH" },
  { "name": "Syrian Arab Republic", "code": "SY" },
  { "name": "Taiwan, Province of China", "code": "TW" },
  { "name": "Tajikistan", "code": "TJ" },
  { "name": "Tanzania, United Republic of", "code": "TZ" },
  { "name": "Thailand", "code": "TH" },
  { "name": "Timor-Leste", "code": "TL" },
  { "name": "Togo", "code": "TG" },
  { "name": "Tokelau", "code": "TK" },
  { "name": "Tonga", "code": "TO" },
  { "name": "Trinidad and Tobago", "code": "TT" },
  { "name": "Tunisia", "code": "TN" },
  { "name": "Turkey", "code": "TR" },
  { "name": "Turkmenistan", "code": "TM" },
  { "name": "Turks and Caicos Islands", "code": "TC" },
  { "name": "Tuvalu", "code": "TV" },
  { "name": "Uganda", "code": "UG" },
  { "name": "Ukraine", "code": "UA" },
  { "name": "United Arab Emirates", "code": "AE" },
  { "name": "United Kingdom", "code": "GB" },
  { "name": "United States", "code": "US" },
  { "name": "United States Minor Outlying Islands", "code": "UM" },
  { "name": "Uruguay", "code": "UY" },
  { "name": "Uzbekistan", "code": "UZ" },
  { "name": "Vanuatu", "code": "VU" },
  { "name": "Venezuela", "code": "VE" },
  { "name": "Viet Nam", "code": "VN" },
  { "name": "Virgin Islands, British", "code": "VG" },
  { "name": "Virgin Islands, U.S.", "code": "VI" },
  { "name": "Wallis and Futuna", "code": "WF" },
  { "name": "Western Sahara", "code": "EH" },
  { "name": "Yemen", "code": "YE" },
  { "name": "Zambia", "code": "ZM" },
  { "name": "Zimbabwe", "code": "ZW" }
];

// Helper function to convert country name to key format
const countryNameToKey = (name: string): string => {
  return name.toLowerCase().replace(/\s+/g, '_').replace(/,/g, '').replace(/'/g, '');
};

// Helper function to get flag emoji from country code
const getFlagEmoji = (countryCode: string): string => {
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map(char => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
};

const swiftTransition = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6
};

interface Template1Data {
  id: string;
  brand_id: string;
  domain: string;
  // Categories
  category_1?: string;
  category_2?: string;
  category_3?: string;
  category_1_products?: string[];
  category_2_products?: string[];
  category_3_products?: string[];
  category_1_image?: string;
  category_2_image?: string;
  category_3_image?: string;
  category_1_subtitle?: string;
  category_2_subtitle?: string;
  category_3_subtitle?: string;
  // Delivery & Returns
  delivery_returns_data?: any;
  // Popup
  popup_title?: string;
  popup_subtitle?: string;
  popup_button_text?: string;
  popup_button_url?: string;
  popup_image_url?: string;
  popup_background_color?: string;
  popup_button_color?: string;
  // Social Media
  social_instagram?: string;
  social_tiktok?: string;
  social_facebook?: string;
  social_x?: string;
  social_youtube?: string;
  social_linkedin?: string;
  social_pinterest?: string;
}

interface Product {
  id: string;
  name: string;
  sku?: string;
  image_url?: string;
  product_type: 'clothes' | 'electronics' | 'other';
}

const tabs = [
  { id: 'categories', label: 'Categories', icon: ShoppingBag },
  { id: 'delivery', label: 'Delivery & Returns', icon: Truck },
  { id: 'popup', label: 'Popup', icon: MessageSquare },
  { id: 'social', label: 'Social Media', icon: Share2 },
];

// Helper function to get tab label with translation
const getTabLabel = (id: string, t: (key: string) => string) => {
  const labels: Record<string, string> = {
    'categories': t('templateSettings.categories'),
    'delivery': t('templateSettings.deliveryReturns'),
    'popup': t('templateSettings.popup'),
    'social': t('templateSettings.socialMedia'),
  };
  return labels[id] || id;
};

export function MobileTemplateSettingsClient() {
  const router = useRouter();
  const { profile } = useAuth();
  const { toast } = useToast();
  const { setHideBottomNav } = useBottomNav();
  const { mode } = useTheme();
  const { t } = useLanguage();
  const isDarkMode = mode === 'dark';
  const [activeTab, setActiveTab] = useState('categories');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [templateData, setTemplateData] = useState<Template1Data | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [showCreateWebsiteModal, setShowCreateWebsiteModal] = useState(false);
  const [hasTemplate1, setHasTemplate1] = useState<boolean | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleOpenSiteBuilder = useCallback(async () => {
    const builderUrl = 'https://my.spensit.com/spensbuild/buildsite';

    try {
      if (Capacitor.isNativePlatform()) {
        await Browser.open({
          url: builderUrl,
          presentationStyle: 'popover',
          toolbarColor: '#ffffff',
        });
      } else if (typeof window !== 'undefined') {
        window.open(builderUrl, '_blank');
      }
    } catch (error) {
      console.error('Error opening site builder:', error);
      toast({
        title: 'Error',
        description: 'Failed to open site builder',
        variant: 'destructive',
      });

      if (typeof window !== 'undefined') {
        window.open(builderUrl, '_system');
      }
    }
  }, [toast]);

  // Category states
  const [categories, setCategories] = useState({
    category1: { name: '', image: '', subtitle: '', products: [] as string[] },
    category2: { name: '', image: '', subtitle: '', products: [] as string[] },
    category3: { name: '', image: '', subtitle: '', products: [] as string[] },
  });

  // Delivery & Returns state
  const [deliveryReturns, setDeliveryReturns] = useState<any>(null);

  // Popup state
  const [popup, setPopup] = useState({
    title: '',
    subtitle: '',
    buttonText: '',
    buttonUrl: '',
    imageUrl: '',
    backgroundColor: '#ffffff',
    buttonColor: '#000000',
  });

  // Social Media state
  const [socialMedia, setSocialMedia] = useState({
    instagram: '',
    tiktok: '',
    facebook: '',
    x: '',
    youtube: '',
    linkedin: '',
    pinterest: '',
  });

  useEffect(() => {
    if (templateData) {
      setHideBottomNav(true);
    } else {
      setHideBottomNav(false);
    }
    return () => {
      setHideBottomNav(false);
    };
  }, [templateData, setHideBottomNav]);

  const fetchTemplateData = useCallback(async () => {
    if (!profile?.brand_id) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('template1' as any)
        .select('*')
        .eq('brand_id', profile.brand_id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No template exists - show modal instead of creating one
          setHasTemplate1(false);
          setShowCreateWebsiteModal(true);
        } else {
          throw error;
        }
      } else {
        if (data) {
          setHasTemplate1(true);
          setTemplateData(data as unknown as Template1Data);
          loadDataIntoState(data as unknown as Template1Data);
        }
      }
    } catch (error: any) {
      console.error('Error fetching template data:', error);
      toast({
        title: t('templateSettings.failedToLoadTemplateSettings'),
        description: t('templateSettings.failedToLoadTemplateSettings'),
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [profile?.brand_id, toast]);

  const loadDataIntoState = (data: Template1Data) => {
    // Load categories
    setCategories({
      category1: {
        name: data.category_1 || '',
        image: data.category_1_image || '',
        subtitle: data.category_1_subtitle || '',
        products: data.category_1_products || [],
      },
      category2: {
        name: data.category_2 || '',
        image: data.category_2_image || '',
        subtitle: data.category_2_subtitle || '',
        products: data.category_2_products || [],
      },
      category3: {
        name: data.category_3 || '',
        image: data.category_3_image || '',
        subtitle: data.category_3_subtitle || '',
        products: data.category_3_products || [],
      },
    });

    // Load delivery & returns
    if (data.delivery_returns_data) {
      setDeliveryReturns(data.delivery_returns_data);
    } else {
      // Default structure - empty countries, user will add them
      setDeliveryReturns({
        page_title: "DELIVERY AND RETURNS",
        page_subtitle: "See below for information about delivery & returns options in your country",
        default_country: "",
        countries: {}
      });
    }

    // Load popup
    setPopup({
      title: data.popup_title || '',
      subtitle: data.popup_subtitle || '',
      buttonText: data.popup_button_text || '',
      buttonUrl: data.popup_button_url || '',
      imageUrl: data.popup_image_url || '',
      backgroundColor: data.popup_background_color || '#ffffff',
      buttonColor: data.popup_button_color || '#000000',
    });

    // Load social media
    setSocialMedia({
      instagram: data.social_instagram || '',
      tiktok: data.social_tiktok || '',
      facebook: data.social_facebook || '',
      x: data.social_x || '',
      youtube: data.social_youtube || '',
      linkedin: data.social_linkedin || '',
      pinterest: data.social_pinterest || '',
    });
  };

  const fetchProducts = useCallback(async () => {
    if (!profile?.brand_id) {
      setLoadingProducts(false);
      return;
    }

    try {
      setLoadingProducts(true);
      const [clothesResult, productsResult, otherItemsResult] = await Promise.all([
        supabase
          .from('clothes')
          .select('id, name, sku, image_url')
          .eq('brand_id', profile.brand_id)
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('products')
          .select('id, product_name, name, sku, product_images')
          .eq('brand_id', profile.brand_id)
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('otheritems' as any)
          .select('id, name, sku, images')
          .eq('brand_id', profile.brand_id)
          .order('created_at', { ascending: false })
          .limit(100)
      ]);

      if (clothesResult.error) throw clothesResult.error;
      if (productsResult.error) throw productsResult.error;
      if (otherItemsResult.error) throw otherItemsResult.error;

      const clothesProducts: Product[] = (clothesResult.data || []).map(item => ({
        id: item.id,
        name: item.name,
        sku: item.sku || undefined,
        image_url: item.image_url || undefined,
        product_type: 'clothes' as const,
      }));

      const electronicsProducts: Product[] = (productsResult.data || []).map((item: any) => {
        const firstImage = item.product_images?.[0];
        const imageUrl = typeof firstImage === 'string' 
          ? firstImage 
          : (firstImage?.url || firstImage?.image_url || undefined);

        return {
          id: item.id,
          name: item.product_name || item.name || 'Unnamed Product',
          sku: item.sku || undefined,
          image_url: imageUrl,
          product_type: 'electronics' as const,
        };
      });

      const otherProducts: Product[] = (otherItemsResult.data || []).map((item: any) => {
        const firstImage = item.images?.[0];
        const imageUrl = typeof firstImage === 'string' 
          ? firstImage 
          : (firstImage?.url || firstImage?.image_url || undefined);

        return {
          id: item.id,
          name: item.name || 'Unnamed Product',
          sku: item.sku || undefined,
          image_url: imageUrl,
          product_type: 'other' as const,
        };
      });

      setProducts([...clothesProducts, ...electronicsProducts, ...otherProducts]);
    } catch (error: any) {
      console.error('Error fetching products:', error);
      toast({
        title: t('templateSettings.failedToFetchProducts'),
        description: t('templateSettings.failedToFetchProducts'),
        variant: "destructive"
      });
    } finally {
      setLoadingProducts(false);
    }
  }, [profile?.brand_id, toast]);

  useEffect(() => {
    if (profile?.brand_id) {
      fetchTemplateData();
      fetchProducts();
    } else {
      // Reset loading state if no profile/brand_id
      setLoading(false);
      setLoadingProducts(false);
    }
  }, [profile?.brand_id, fetchTemplateData, fetchProducts]);

  const handleSave = async () => {
    if (!templateData || !profile?.brand_id) return;

    try {
      setSaving(true);

      const updateData: any = {
        // Categories
        category_1: categories.category1.name,
        category_2: categories.category2.name,
        category_3: categories.category3.name,
        category_1_image: categories.category1.image,
        category_2_image: categories.category2.image,
        category_3_image: categories.category3.image,
        category_1_subtitle: categories.category1.subtitle,
        category_2_subtitle: categories.category2.subtitle,
        category_3_subtitle: categories.category3.subtitle,
        category_1_products: categories.category1.products,
        category_2_products: categories.category2.products,
        category_3_products: categories.category3.products,
        // Delivery & Returns
        delivery_returns_data: deliveryReturns,
        // Popup
        popup_title: popup.title,
        popup_subtitle: popup.subtitle,
        popup_button_text: popup.buttonText,
        popup_button_url: popup.buttonUrl,
        popup_image_url: popup.imageUrl,
        popup_background_color: popup.backgroundColor,
        popup_button_color: popup.buttonColor,
        // Social Media
        social_instagram: socialMedia.instagram,
        social_tiktok: socialMedia.tiktok,
        social_facebook: socialMedia.facebook,
        social_x: socialMedia.x,
        social_youtube: socialMedia.youtube,
        social_linkedin: socialMedia.linkedin,
        social_pinterest: socialMedia.pinterest,
      };

      const { error } = await supabase
        .from('template1' as any)
        .update(updateData)
        .eq('id', templateData.id);

      if (error) throw error;

      toast({
        title: t('templateSettings.templateSettingsSavedSuccessfully'),
        description: t('templateSettings.templateSettingsSavedSuccessfully'),
      });
    } catch (error: any) {
      console.error('Error saving template data:', error);
      toast({
        title: t('templateSettings.failedToSaveTemplateSettings'),
        description: t('templateSettings.failedToSaveTemplateSettings'),
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-gray-50 dark:bg-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-gray-900 dark:text-white" />
          <p className="text-gray-600 dark:text-gray-300">{t('templateSettings.loadingTemplateSettings')}</p>
        </div>
      </div>
    );
  }

  // Show modal if no template1 entry exists
  if (hasTemplate1 === false) {
    return (
      <>
        <div className="fixed inset-0 bg-gray-50 dark:bg-black flex items-center justify-center">
          <div className="text-center px-4">
            <Globe className="w-16 h-16 text-gray-400 dark:text-gray-600 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{t('templateSettings.noWebsiteFound')}</h2>
            <p className="text-gray-600 dark:text-gray-300 mb-6">{t('templateSettings.youDontHaveAWebsiteYet')}</p>
            <Button
              onClick={() => setShowCreateWebsiteModal(true)}
              className="bg-black dark:bg-white text-white dark:text-black"
            >
              {t('templateSettings.createYourFreeWebsite')}
            </Button>
          </div>
        </div>
        <CreateWebsiteModal
          isOpen={showCreateWebsiteModal}
          onClose={() => {
            setShowCreateWebsiteModal(false);
            router.back();
          }}
        />
      </>
    );
  }

  return (
    <>
      <div className="fixed inset-0 bg-gray-50 dark:bg-black flex flex-col" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
      {/* Header */}
      <motion.div 
        className="bg-transparent px-4 pt-6 pb-4"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={swiftTransition}
        style={{ paddingTop: 'calc(47px + env(safe-area-inset-top))' }}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <motion.button
              onClick={() => router.back()}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700"
              whileTap={{ scale: 0.95 }}
            >
              <ArrowLeft className="w-6 h-6 text-gray-900 dark:text-white" />
            </motion.button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('templateSettings.title')}</h1>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{t('templateSettings.subtitle')}</p>
            </div>
          </div>
          <motion.button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 rounded-full bg-black dark:bg-white text-white dark:text-black font-medium shadow-lg flex items-center gap-2"
            whileTap={{ scale: 0.95 }}
          >
            {saving ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Save className="w-5 h-5" />
            )}
            {t('templateSettings.save')}
          </motion.button>
        </div>

        <motion.button
          onClick={handleOpenSiteBuilder}
          className="w-full mb-4 flex items-center justify-center gap-2 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 py-3 text-sm font-semibold text-gray-900 dark:text-white shadow-sm"
          whileTap={{ scale: 0.97 }}
        >
          <Globe className="w-4 h-4" />
          {t('templateSettings.modifySite')}
        </motion.button>

        {/* Tabs */}
        <div className="flex space-x-2 overflow-x-auto scrollbar-hide pb-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <motion.button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-full transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? "bg-black dark:bg-white text-white dark:text-black shadow-lg"
                    : "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700"
                }`}
                whileTap={{ scale: 0.95 }}
              >
                <Icon className="w-4 h-4" />
                {getTabLabel(tab.id, t)}
              </motion.button>
            );
          })}
        </div>
      </motion.div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        <AnimatePresence mode="wait">
          {activeTab === 'categories' && (
            <CategoriesSection
              key="categories"
              categories={categories}
              setCategories={setCategories}
              products={products}
              loadingProducts={loadingProducts}
            />
          )}
          {activeTab === 'delivery' && (
            <DeliveryReturnsSection
              key="delivery"
              deliveryReturns={deliveryReturns}
              setDeliveryReturns={setDeliveryReturns}
            />
          )}
          {activeTab === 'popup' && (
            <PopupSection
              key="popup"
              popup={popup}
              setPopup={setPopup}
            />
          )}
          {activeTab === 'social' && (
            <SocialMediaSection
              key="social"
              socialMedia={socialMedia}
              setSocialMedia={setSocialMedia}
            />
          )}
        </AnimatePresence>
      </div>
      </div>
      <CreateWebsiteModal
        isOpen={showCreateWebsiteModal}
        onClose={() => {
          setShowCreateWebsiteModal(false);
          router.back();
        }}
      />
    </>
  );
}

// Categories Section Component
function CategoriesSection({ 
  categories, 
  setCategories, 
  products, 
  loadingProducts 
}: { 
  categories: any; 
  setCategories: any; 
  products: Product[]; 
  loadingProducts: boolean;
}) {
  const { t } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<'category1' | 'category2' | 'category3'>('category1');
  const [showProductSelector, setShowProductSelector] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentCategory = categories[selectedCategory];
  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.sku?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const addProductToCategory = (productId: string) => {
    if (!currentCategory.products.includes(productId)) {
      setCategories((prev: any) => ({
        ...prev,
        [selectedCategory]: {
          ...prev[selectedCategory],
          products: [...prev[selectedCategory].products, productId]
        }
      }));
    }
  };

  const removeProductFromCategory = (productId: string) => {
    setCategories((prev: any) => ({
      ...prev,
      [selectedCategory]: {
        ...prev[selectedCategory],
        products: prev[selectedCategory].products.filter((id: string) => id !== productId)
      }
    }));
  };

  const getProductById = (id: string) => products.find(p => p.id === id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={swiftTransition}
      className="space-y-4"
    >
      {/* Category Selector */}
      <div className="flex space-x-2 overflow-x-auto scrollbar-hide pb-2">
        {['category1', 'category2', 'category3'].map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat as any)}
            className={`py-2 px-4 text-sm font-semibold rounded-full whitespace-nowrap ${
              selectedCategory === cat
                ? "bg-black dark:bg-white text-white dark:text-black"
                : "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700"
            }`}
          >
            {t('templateSettings.category')} {cat.slice(-1)}
          </button>
        ))}
      </div>

      {/* Category Form */}
      <div className="bg-white dark:bg-gray-800 rounded-3xl p-4 space-y-4 shadow-sm">
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">{t('templateSettings.categoryName')}</label>
          <Input
            value={currentCategory.name}
            onChange={(e) => setCategories((prev: any) => ({
              ...prev,
              [selectedCategory]: { ...prev[selectedCategory], name: e.target.value }
            }))}
            placeholder="e.g., T-shirts"
            className="rounded-xl"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">{t('templateSettings.subtitle')}</label>
          <Input
            value={currentCategory.subtitle}
            onChange={(e) => setCategories((prev: any) => ({
              ...prev,
              [selectedCategory]: { ...prev[selectedCategory], subtitle: e.target.value }
            }))}
            placeholder={t('templateSettings.categorySubtitle')}
            className="rounded-xl"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">{t('templateSettings.imageUrl')}</label>
          <Input
            value={currentCategory.image}
            onChange={(e) => setCategories((prev: any) => ({
              ...prev,
              [selectedCategory]: { ...prev[selectedCategory], image: e.target.value }
            }))}
            placeholder="https://example.com/image.jpg"
            className="rounded-xl"
          />
          {currentCategory.image && (
            <div className="mt-2 w-full h-32 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-700">
              <Image
                src={currentCategory.image}
                alt="Category"
                width={400}
                height={200}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
          )}
        </div>

        {/* Products List */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('templateSettings.products')} ({currentCategory.products.length})</label>
            <Button
              onClick={() => setShowProductSelector(true)}
              size="sm"
              className="rounded-full bg-black dark:bg-white text-white dark:text-black"
            >
              <Plus className="w-4 h-4 mr-1" />
              {t('templateSettings.addProducts')}
            </Button>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {currentCategory.products.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">{t('templateSettings.noProductsAdded')}</p>
            ) : (
              currentCategory.products.map((productId: string) => {
                const product = getProductById(productId);
                if (!product) return null;
                return (
                  <div
                    key={productId}
                    className="flex items-center gap-3 p-2 bg-gray-50 dark:bg-gray-700 rounded-xl"
                  >
                    {product.image_url && (
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-600">
                        <Image
                          src={product.image_url}
                          alt={product.name}
                          width={48}
                          height={48}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{product.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{product.product_type}</p>
                    </div>
                    <button
                      onClick={() => removeProductFromCategory(productId)}
                      className="p-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
                    >
                      <X className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Product Selector Modal - Slides up from bottom like dashboard hamburger menu */}
      {mounted && typeof window !== 'undefined' ? createPortal(
        <AnimatePresence mode="wait">
          {showProductSelector && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.6 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                className="fixed inset-0 bg-black backdrop-blur-sm"
                style={{ zIndex: 10001 }}
                onClick={() => setShowProductSelector(false)}
              />

              {/* Modal */}
              <motion.div
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: '100%', opacity: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 400,
                  damping: 30,
                  mass: 0.8,
                }}
                className="fixed bottom-0 left-0 right-0 bg-[#f5f5f5] dark:bg-gray-900 rounded-t-3xl shadow-2xl max-h-[85vh] flex flex-col"
                style={{
                  zIndex: 10002,
                  paddingBottom: 'max(env(safe-area-inset-bottom), 24px)',
                }}
              >
                {/* Drag Handle */}
                <motion.div 
                  className="flex justify-center pt-3 pb-4"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1, duration: 0.3 }}
                >
                  <motion.div
                    className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full"
                    whileHover={{ backgroundColor: '#9ca3af', scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                  />
                </motion.div>

                {/* Header with Search */}
                <div className="px-6 pb-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">{t('templateSettings.selectProducts')}</h3>
                    <button
                      onClick={() => setShowProductSelector(false)}
                      className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      <X className="w-5 h-5 text-gray-900 dark:text-white" />
                    </button>
                  </div>
                  <Input
                    placeholder={t('templateSettings.searchProducts')}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="rounded-xl"
                  />
                </div>

                {/* Products List */}
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2">
                  {loadingProducts ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-gray-400 dark:text-gray-500" />
                    </div>
                  ) : filteredProducts.length === 0 ? (
                    <p className="text-center text-gray-500 dark:text-gray-400 py-8">{t('templateSettings.noProductsFound')}</p>
                  ) : (
                    filteredProducts.map((product) => {
                      const isSelected = currentCategory.products.includes(product.id);
                      return (
                        <div
                          key={product.id}
                          onClick={() => {
                            if (isSelected) {
                              removeProductFromCategory(product.id);
                            } else {
                              addProductToCategory(product.id);
                            }
                          }}
                          className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                            isSelected
                              ? 'border-black dark:border-white bg-gray-50 dark:bg-gray-700'
                              : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600'
                          }`}
                        >
                          {product.image_url && (
                            <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-600 flex-shrink-0">
                              <Image
                                src={product.image_url}
                                alt={product.name}
                                width={48}
                                height={48}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{product.name}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{product.product_type}</p>
                          </div>
                          {isSelected && (
                            <div className="w-5 h-5 rounded-full bg-black dark:bg-white flex items-center justify-center flex-shrink-0">
                              <X className="w-3 h-3 text-white dark:text-black" />
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      ) : null}
    </motion.div>
  );
}

// Delivery & Returns Section Component
function DeliveryReturnsSection({ 
  deliveryReturns, 
  setDeliveryReturns 
}: { 
  deliveryReturns: any; 
  setDeliveryReturns: any;
}) {
  const { t } = useLanguage();
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [showCountrySelector, setShowCountrySelector] = useState(false);
  const [countrySearchTerm, setCountrySearchTerm] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updateDeliveryReturns = (path: string[], value: any) => {
    setDeliveryReturns((prev: any) => {
      const newData = { ...prev };
      let current = newData;
      for (let i = 0; i < path.length - 1; i++) {
        if (!current[path[i]]) current[path[i]] = {};
        current = current[path[i]];
      }
      current[path[path.length - 1]] = value;
      return newData;
    });
  };

  // Get list of added countries
  const addedCountries = Object.keys(deliveryReturns?.countries || {});
  
  // Get country info from key
  const getCountryFromKey = (key: string) => {
    return COUNTRIES.find(c => countryNameToKey(c.name) === key);
  };

  // Filter countries for selector
  const filteredCountries = COUNTRIES.filter(country => 
    country.name.toLowerCase().includes(countrySearchTerm.toLowerCase()) ||
    country.code.toLowerCase().includes(countrySearchTerm.toLowerCase())
  );

  // Add a new country
  const addCountry = (country: typeof COUNTRIES[0]) => {
    const countryKey = countryNameToKey(country.name);
    const flagEmoji = getFlagEmoji(country.code);
    
    setDeliveryReturns((prev: any) => {
      const newData = { ...prev };
      if (!newData.countries) newData.countries = {};
      
      // Only add if not already exists
      if (!newData.countries[countryKey]) {
        newData.countries[countryKey] = {
          name: country.name,
          flag_emoji: flagEmoji,
          delivery: {
            shipping_options: []
          },
          returns: {
            title: `About {brand_name} returns`,
            description: "",
            returns_fee: "",
            policy_links: []
          }
        };
      }
      
      return newData;
    });
    
    setShowCountrySelector(false);
    setCountrySearchTerm('');
    setSelectedCountry(countryKey);
  };

  // Remove a country
  const removeCountry = (countryKey: string) => {
    setDeliveryReturns((prev: any) => {
      const newData = { ...prev };
      if (newData.countries && newData.countries[countryKey]) {
        delete newData.countries[countryKey];
      }
      // If we removed the selected country, select the first available or null
      if (selectedCountry === countryKey) {
        const remaining = Object.keys(newData.countries || {});
        setSelectedCountry(remaining.length > 0 ? remaining[0] : null);
      }
      return newData;
    });
  };

  // Set selected country to first available if none selected
  useEffect(() => {
    if (!selectedCountry && addedCountries.length > 0) {
      setSelectedCountry(addedCountries[0]);
    }
  }, [addedCountries, selectedCountry]);

  const currentCountry = selectedCountry ? deliveryReturns?.countries?.[selectedCountry] : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={swiftTransition}
      className="space-y-4"
    >
      {/* Page Settings */}
      <div className="bg-white dark:bg-gray-800 rounded-3xl p-4 space-y-4 shadow-sm">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{t('templateSettings.pageSettings')}</h3>
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">{t('templateSettings.pageTitle')}</label>
          <Input
            value={deliveryReturns?.page_title || ''}
            onChange={(e) => updateDeliveryReturns(['page_title'], e.target.value)}
            className="rounded-xl"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">{t('templateSettings.pageSubtitle')}</label>
          <Textarea
            value={deliveryReturns?.page_subtitle || ''}
            onChange={(e) => updateDeliveryReturns(['page_subtitle'], e.target.value)}
            className="rounded-xl"
            rows={2}
          />
        </div>
      </div>

      {/* Added Countries List */}
      <div className="bg-white dark:bg-gray-800 rounded-3xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">{t('templateSettings.countries')}</h3>
          <Button
            onClick={() => setShowCountrySelector(true)}
            size="sm"
            className="rounded-full bg-black dark:bg-white text-white dark:text-black"
          >
            <Plus className="w-4 h-4 mr-1" />
            {t('templateSettings.addCountry')}
          </Button>
        </div>
        
        {addedCountries.length === 0 ? (
          <div className="text-center py-8">
            <Globe className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">{t('templateSettings.noCountriesAddedYet')}</p>
            <Button
              onClick={() => setShowCountrySelector(true)}
              className="rounded-full bg-black dark:bg-white text-white dark:text-black"
            >
              <Plus className="w-4 h-4 mr-1" />
              {t('templateSettings.addYourFirstCountry')}
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {addedCountries.map((countryKey) => {
              const country = getCountryFromKey(countryKey);
              const countryData = deliveryReturns?.countries?.[countryKey];
              const isSelected = selectedCountry === countryKey;
              
              return (
                <div
                  key={countryKey}
                  onClick={() => setSelectedCountry(countryKey)}
                  className={`flex items-center justify-between p-3 rounded-xl border-2 cursor-pointer transition-all ${
                    isSelected
                      ? 'border-black dark:border-white bg-gray-50 dark:bg-gray-700'
                      : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <div className="flex items-center gap-3 flex-1">
                    <span className="text-2xl">{countryData?.flag_emoji || (country ? getFlagEmoji(country.code) : '🌍')}</span>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {countryData?.name || country?.name || countryKey}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {(countryData?.delivery?.shipping_options || []).length} {t('templateSettings.shippingOptions').toLowerCase()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isSelected && (
                      <div className="w-2 h-2 rounded-full bg-black dark:bg-white"></div>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeCountry(countryKey);
                      }}
                      className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      <Trash2 className="w-4 h-4 text-red-500 dark:text-red-400" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Country Settings */}
      {selectedCountry && currentCountry && (
        <div className="bg-white dark:bg-gray-800 rounded-3xl p-4 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              {currentCountry.name} {currentCountry.flag_emoji}
            </h3>
            <button
              onClick={() => removeCountry(selectedCountry)}
              className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
            >
              <Trash2 className="w-5 h-5 text-red-500 dark:text-red-400" />
            </button>
          </div>

          {/* Returns Section */}
          <div className="space-y-3">
            <h4 className="font-semibold text-gray-900 dark:text-white">{t('templateSettings.returns')}</h4>
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">{t('templateSettings.returnsTitle')}</label>
              <Input
                value={currentCountry.returns?.title || ''}
                onChange={(e) => updateDeliveryReturns(['countries', selectedCountry, 'returns', 'title'], e.target.value)}
                className="rounded-xl"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">{t('templateSettings.returnsDescription')}</label>
              <Textarea
                value={currentCountry.returns?.description || ''}
                onChange={(e) => updateDeliveryReturns(['countries', selectedCountry, 'returns', 'description'], e.target.value)}
                className="rounded-xl"
                rows={3}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">{t('templateSettings.returnsFee')}</label>
              <Input
                value={currentCountry.returns?.returns_fee || ''}
                onChange={(e) => updateDeliveryReturns(['countries', selectedCountry, 'returns', 'returns_fee'], e.target.value)}
                placeholder="e.g., $8.99"
                className="rounded-xl"
              />
            </div>
          </div>

          {/* Shipping Options */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-gray-900 dark:text-white">{t('templateSettings.shippingOptions')}</h4>
              <Button
                size="sm"
                onClick={() => {
                  const options = currentCountry.delivery?.shipping_options || [];
                  updateDeliveryReturns(
                    ['countries', selectedCountry, 'delivery', 'shipping_options'],
                    [...options, { id: `option_${Date.now()}`, title: '', price: '', icon: 'truck' }]
                  );
                }}
                className="rounded-full bg-black dark:bg-white text-white dark:text-black"
              >
                <Plus className="w-4 h-4 mr-1" />
                {t('templateSettings.addOption')}
              </Button>
            </div>
            {(currentCountry.delivery?.shipping_options || []).map((option: any, index: number) => (
              <div key={option.id || index} className="p-3 bg-gray-50 dark:bg-gray-700 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium dark:text-gray-300">{t('templateSettings.option')} {index + 1}</span>
                  <button
                    onClick={() => {
                      const options = currentCountry.delivery?.shipping_options || [];
                      updateDeliveryReturns(
                        ['countries', selectedCountry, 'delivery', 'shipping_options'],
                        options.filter((_: any, i: number) => i !== index)
                      );
                    }}
                    className="p-1 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
                  >
                    <Trash2 className="w-4 h-4 text-red-500 dark:text-red-400" />
                  </button>
                </div>
                <Input
                  placeholder={t('templateSettings.title')}
                  value={option.title || ''}
                  onChange={(e) => {
                    const options = [...(currentCountry.delivery?.shipping_options || [])];
                    options[index] = { ...options[index], title: e.target.value };
                    updateDeliveryReturns(['countries', selectedCountry, 'delivery', 'shipping_options'], options);
                  }}
                  className="rounded-xl"
                />
                <Input
                  placeholder={t('templateSettings.price')}
                  value={option.price || ''}
                  onChange={(e) => {
                    const options = [...(currentCountry.delivery?.shipping_options || [])];
                    options[index] = { ...options[index], price: e.target.value };
                    updateDeliveryReturns(['countries', selectedCountry, 'delivery', 'shipping_options'], options);
                  }}
                  className="rounded-xl"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Country Selector Modal - Slides up from bottom like dashboard hamburger menu */}
      {mounted && typeof window !== 'undefined' ? createPortal(
        <AnimatePresence mode="wait">
          {showCountrySelector && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.6 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                className="fixed inset-0 bg-black backdrop-blur-sm"
                style={{ zIndex: 10001 }}
                onClick={() => {
                  setShowCountrySelector(false);
                  setCountrySearchTerm('');
                }}
              />

              {/* Modal */}
              <motion.div
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: '100%', opacity: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 400,
                  damping: 30,
                  mass: 0.8,
                }}
                className="fixed bottom-0 left-0 right-0 bg-[#f5f5f5] dark:bg-gray-900 rounded-t-3xl shadow-2xl max-h-[85vh] flex flex-col"
                style={{
                  zIndex: 10002,
                  paddingBottom: 'max(env(safe-area-inset-bottom), 24px)',
                }}
              >
                {/* Drag Handle */}
                <motion.div 
                  className="flex justify-center pt-3 pb-4"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1, duration: 0.3 }}
                >
                  <motion.div
                    className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full"
                    whileHover={{ backgroundColor: '#9ca3af', scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                  />
                </motion.div>

                {/* Header with Search */}
                <div className="px-6 pb-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">{t('templateSettings.selectCountry')}</h3>
                    <button
                      onClick={() => {
                        setShowCountrySelector(false);
                        setCountrySearchTerm('');
                      }}
                      className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      <X className="w-5 h-5 text-gray-900 dark:text-white" />
                    </button>
                  </div>
                  <Input
                    placeholder={t('templateSettings.searchCountries')}
                    value={countrySearchTerm}
                    onChange={(e) => setCountrySearchTerm(e.target.value)}
                    className="rounded-xl"
                  />
                </div>

                {/* Countries List */}
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2">
                  {filteredCountries.length === 0 ? (
                    <p className="text-center text-gray-500 dark:text-gray-400 py-8">{t('templateSettings.noCountriesFound')}</p>
                  ) : (
                    filteredCountries.map((country) => {
                      const countryKey = countryNameToKey(country.name);
                      const isAdded = addedCountries.includes(countryKey);
                      const flagEmoji = getFlagEmoji(country.code);
                      
                      return (
                        <div
                          key={country.code}
                          onClick={() => {
                            if (!isAdded) {
                              addCountry(country);
                            }
                          }}
                          className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                            isAdded
                              ? 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700 opacity-60'
                              : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600'
                          }`}
                        >
                          <span className="text-2xl">{flagEmoji}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{country.name}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{country.code}</p>
                          </div>
                          {isAdded && (
                            <div className="w-5 h-5 rounded-full bg-green-500 dark:bg-green-600 flex items-center justify-center flex-shrink-0">
                              <X className="w-3 h-3 text-white" />
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      ) : null}
    </motion.div>
  );
}

// Popup Section Component
function PopupSection({ popup, setPopup }: { popup: any; setPopup: any }) {
  const { t } = useLanguage();
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={swiftTransition}
      className="space-y-4"
    >
      <div className="bg-white dark:bg-gray-800 rounded-3xl p-4 space-y-4 shadow-sm">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{t('templateSettings.popupSettings')}</h3>

        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">{t('templateSettings.popupTitle')}</label>
          <Input
            value={popup.title}
            onChange={(e) => setPopup({ ...popup, title: e.target.value })}
            placeholder={t('templateSettings.popupTitle')}
            className="rounded-xl"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">{t('templateSettings.popupSubtitle')}</label>
          <Textarea
            value={popup.subtitle}
            onChange={(e) => setPopup({ ...popup, subtitle: e.target.value })}
            placeholder={t('templateSettings.popupSubtitle')}
            className="rounded-xl"
            rows={3}
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">{t('templateSettings.buttonText')}</label>
          <Input
            value={popup.buttonText}
            onChange={(e) => setPopup({ ...popup, buttonText: e.target.value })}
            placeholder="e.g., Shop Now"
            className="rounded-xl"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">{t('templateSettings.buttonUrl')}</label>
          <Input
            value={popup.buttonUrl}
            onChange={(e) => setPopup({ ...popup, buttonUrl: e.target.value })}
            placeholder="https://example.com"
            className="rounded-xl"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">{t('templateSettings.imageUrl')}</label>
          <Input
            value={popup.imageUrl}
            onChange={(e) => setPopup({ ...popup, imageUrl: e.target.value })}
            placeholder="https://example.com/image.jpg"
            className="rounded-xl"
          />
          {popup.imageUrl && (
            <div className="mt-2 w-full h-48 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-700">
              <Image
                src={popup.imageUrl}
                alt="Popup"
                width={400}
                height={300}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">{t('templateSettings.backgroundColor')}</label>
            <div className="flex gap-2">
              <Input
                type="color"
                value={popup.backgroundColor}
                onChange={(e) => setPopup({ ...popup, backgroundColor: e.target.value })}
                className="w-16 h-10 rounded-xl"
              />
              <Input
                value={popup.backgroundColor}
                onChange={(e) => setPopup({ ...popup, backgroundColor: e.target.value })}
                placeholder="#ffffff"
                className="flex-1 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">{t('templateSettings.buttonColor')}</label>
            <div className="flex gap-2">
              <Input
                type="color"
                value={popup.buttonColor}
                onChange={(e) => setPopup({ ...popup, buttonColor: e.target.value })}
                className="w-16 h-10 rounded-xl"
              />
              <Input
                value={popup.buttonColor}
                onChange={(e) => setPopup({ ...popup, buttonColor: e.target.value })}
                placeholder="#000000"
                className="flex-1 rounded-xl"
              />
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// Social Media Section Component
function SocialMediaSection({ socialMedia, setSocialMedia }: { socialMedia: any; setSocialMedia: any }) {
  const { t } = useLanguage();
  const socialPlatforms = [
    { key: 'instagram', label: t('templateSettings.instagram'), icon: '📷' },
    { key: 'tiktok', label: t('templateSettings.tiktok'), icon: '🎵' },
    { key: 'facebook', label: t('templateSettings.facebook'), icon: '👥' },
    { key: 'x', label: t('templateSettings.x'), icon: '🐦' },
    { key: 'youtube', label: t('templateSettings.youtube'), icon: '▶️' },
    { key: 'linkedin', label: t('templateSettings.linkedin'), icon: '💼' },
    { key: 'pinterest', label: t('templateSettings.pinterest'), icon: '📌' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={swiftTransition}
      className="space-y-4"
    >
      <div className="bg-white dark:bg-gray-800 rounded-3xl p-4 space-y-4 shadow-sm">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{t('templateSettings.socialMediaLinks')}</h3>
        {socialPlatforms.map((platform) => (
          <div key={platform.key}>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
              <span>{platform.icon}</span>
              {platform.label}
            </label>
            <Input
              value={socialMedia[platform.key] || ''}
              onChange={(e) => setSocialMedia({ ...socialMedia, [platform.key]: e.target.value })}
              placeholder={`https://${platform.key}.com/your-profile`}
              className="rounded-xl"
            />
          </div>
        ))}
      </div>
    </motion.div>
  );
}

