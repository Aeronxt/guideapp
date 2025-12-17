'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowLeft, 
  ChevronDown,
  ChevronUp,
  Tag,
  Globe,
  Star,
  Minus,
  Plus,
  Check,
  X,
  Search,
  MapPin,
  Home,
  Users,
  Bed,
  Bath,
  Square,
  AlertCircle,
  Calendar as CalendarIcon,
  Link as LinkIcon,
  Copy,
  Share2
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useToast } from '@/hooks/use-toast';
import { useCurrency, CURRENCY_OPTIONS, CURRENCY_SYMBOLS } from '@/contexts/CurrencyContext';
import { CustomerBrowser } from '@/app/components/customers/CustomerBrowser';
import { CustomerModal } from '@/app/components/customers/CustomerModal';
import { Switch } from '@/app/components/ui/switch';
import { Calendar } from '@/app/components/ui/calendar';
import { DateRange } from 'react-day-picker';

// Country list from docs/country.md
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
  { "name": "Palestine", "code": "PS" },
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

const countryOptions = COUNTRIES.map(country => ({
  label: country.name,
  value: country.name
}));

// --- Reusable Custom Select Component ---
interface CustomSelectProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: { label: string; value: string }[];
  icon?: React.ComponentType<{ className?: string }>;
  placeholder?: string;
}

const CustomSelect = ({ label, value, onChange, options, icon: Icon, placeholder = "Select..." }: CustomSelectProps) => {
  const [isOpen, setIsOpen] = useState(false);
  
  // Find the selected option object to display its label, otherwise use the value itself
  const selectedOption = options.find((o: { label: string; value: string }) => o.value === value);
  const displayLabel = selectedOption ? selectedOption.label : value;

  return (
    <div className="space-y-1.5 relative">
      {label && <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">{label}</label>}
      
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between text-left focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all hover:bg-gray-100"
      >
        <div className="flex items-center gap-2 truncate">
          {Icon && <Icon className="w-4 h-4 text-gray-500" />}
          <span className={`text-sm ${value ? 'text-gray-900' : 'text-gray-400'}`}>
            {value ? displayLabel : placeholder}
          </span>
        </div>
        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      
      {/* Dropdown Menu */}
      {isOpen && (
        <>
          {/* Backdrop to close on click outside */}
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          
          <div className="absolute z-20 w-full mt-2 bg-white border border-gray-100 rounded-xl shadow-xl max-h-60 overflow-y-auto py-1 animate-in fade-in zoom-in-95 duration-100">
            {options.map((option: { label: string; value: string }) => (
              <button
                key={option.value}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between group transition-colors
                  ${value === option.value ? 'bg-rose-50 text-rose-700' : 'text-gray-700 hover:bg-gray-50'}`}
              >
                <span>{option.label}</span>
                {value === option.value && <Check className="w-4 h-4" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  booking?: any | null;
}

// Property Browser Modal Component
interface PropertyBrowserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (property: any) => void;
  properties: any[];
  selectedPropertyId?: string;
}

const PropertyBrowserModal = ({ isOpen, onClose, onSelect, properties, selectedPropertyId }: PropertyBrowserModalProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProperty, setSelectedProperty] = useState<any | null>(null);

  // Filter properties based on search
  const filteredProperties = properties.filter((property: any) => {
    const search = searchTerm.toLowerCase();
    return (
      property.property_name?.toLowerCase().includes(search) ||
      property.city?.toLowerCase().includes(search) ||
      property.country?.toLowerCase().includes(search) ||
      property.description?.toLowerCase().includes(search) ||
      property.property_type?.toLowerCase().includes(search)
    );
  });

  // Set selected property when modal opens
  useEffect(() => {
    if (isOpen && selectedPropertyId) {
      const prop = properties.find((p: any) => p.id === selectedPropertyId);
      if (prop) {
        setSelectedProperty(prop);
      }
    } else if (isOpen && properties.length > 0) {
      setSelectedProperty(properties[0]);
    }
  }, [isOpen, selectedPropertyId, properties]);

  if (!isOpen) return null;

  const handleSelect = () => {
    if (selectedProperty) {
      onSelect(selectedProperty);
      onClose();
    }
  };

  const getPropertyImage = (property: any) => {
    if (property.images && Array.isArray(property.images) && property.images.length > 0) {
      return property.images[0];
    }
    if (property.primary_image) {
      return property.primary_image;
    }
    return 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?q=80&w=300&auto=format&fit=crop';
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col z-[61]">
        {/* Header */}
        <header className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">Select Property</h2>
            <p className="text-sm text-gray-500 mt-1">Choose a property for this booking</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </header>

        <div className="flex flex-1 overflow-hidden">
          {/* Property List */}
          <div className="w-1/2 border-r border-gray-200 flex flex-col">
            {/* Search Bar */}
            <div className="p-6 border-b border-gray-200">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search properties..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-gray-50 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Properties List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {filteredProperties.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Home className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                  <p>No properties found</p>
                </div>
              ) : (
                filteredProperties.map((property: any) => (
                  <div
                    key={property.id}
                    onClick={() => setSelectedProperty(property)}
                    className={`flex items-center gap-4 p-4 rounded-2xl transition-all cursor-pointer border-2 ${
                      selectedProperty?.id === property.id
                        ? 'bg-rose-50 border-rose-300 shadow-md'
                        : 'hover:bg-gray-50 border-transparent hover:border-gray-200'
                    }`}
                  >
                    <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 bg-gray-200">
                      <img
                        src={getPropertyImage(property)}
                        alt={property.property_name || 'Property'}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 truncate">
                        {property.property_name || 'Unnamed Property'}
                      </h3>
                      <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
                        {property.city && (
                          <>
                            <MapPin className="w-4 h-4" />
                            <span>{property.city}</span>
                            {property.country && <span>, {property.country}</span>}
                          </>
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-xs text-gray-600">
                        {property.property_type && (
                          <span className="px-2 py-1 bg-gray-100 rounded-full">
                            {property.property_type}
                          </span>
                        )}
                        {property.bedrooms && (
                          <span className="flex items-center gap-1">
                            <Bed className="w-3 h-3" />
                            {property.bedrooms}
                          </span>
                        )}
                      </div>
                    </div>
                    {selectedProperty?.id === property.id && (
                      <Check className="w-5 h-5 text-rose-600 flex-shrink-0" />
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Property Details */}
          <div className="w-1/2 flex flex-col">
            {selectedProperty ? (
              <>
                <div className="flex-1 overflow-y-auto p-6">
                  {/* Image */}
                  <div className="w-full h-64 rounded-2xl overflow-hidden mb-6 bg-gray-200">
                    <img
                      src={getPropertyImage(selectedProperty)}
                      alt={selectedProperty.property_name || 'Property'}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Property Info */}
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-2xl font-semibold text-gray-900">
                        {selectedProperty.property_name || 'Unnamed Property'}
                      </h3>
                      {selectedProperty.city && (
                        <div className="flex items-center gap-2 text-gray-500 mt-1">
                          <MapPin className="w-4 h-4" />
                          <span>
                            {selectedProperty.city}
                            {selectedProperty.country && `, ${selectedProperty.country}`}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Property Features */}
                    <div className="grid grid-cols-2 gap-4 py-4 border-y border-gray-200">
                      {selectedProperty.property_type && (
                        <div className="flex items-center gap-2">
                          <Home className="w-5 h-5 text-gray-400" />
                          <div>
                            <p className="text-xs text-gray-500">Type</p>
                            <p className="text-sm font-medium">{selectedProperty.property_type}</p>
                          </div>
                        </div>
                      )}
                      {selectedProperty.bedrooms !== null && selectedProperty.bedrooms !== undefined && (
                        <div className="flex items-center gap-2">
                          <Bed className="w-5 h-5 text-gray-400" />
                          <div>
                            <p className="text-xs text-gray-500">Bedrooms</p>
                            <p className="text-sm font-medium">{selectedProperty.bedrooms}</p>
                          </div>
                        </div>
                      )}
                      {selectedProperty.beds !== null && selectedProperty.beds !== undefined && (
                        <div className="flex items-center gap-2">
                          <Bed className="w-5 h-5 text-gray-400" />
                          <div>
                            <p className="text-xs text-gray-500">Beds</p>
                            <p className="text-sm font-medium">{selectedProperty.beds}</p>
                          </div>
                        </div>
                      )}
                      {selectedProperty.bathrooms && (
                        <div className="flex items-center gap-2">
                          <Bath className="w-5 h-5 text-gray-400" />
                          <div>
                            <p className="text-xs text-gray-500">Bathrooms</p>
                            <p className="text-sm font-medium">{selectedProperty.bathrooms}</p>
                          </div>
                        </div>
                      )}
                      {selectedProperty.max_guests && (
                        <div className="flex items-center gap-2">
                          <Users className="w-5 h-5 text-gray-400" />
                          <div>
                            <p className="text-xs text-gray-500">Max Guests</p>
                            <p className="text-sm font-medium">{selectedProperty.max_guests}</p>
                          </div>
                        </div>
                      )}
                      {selectedProperty.property_size && (
                        <div className="flex items-center gap-2">
                          <Square className="w-5 h-5 text-gray-400" />
                          <div>
                            <p className="text-xs text-gray-500">Size</p>
                            <p className="text-sm font-medium">
                              {selectedProperty.property_size} {selectedProperty.property_size_unit || 'sq ft'}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Description */}
                    {selectedProperty.description && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 mb-2">Description</h4>
                        <p className="text-sm text-gray-600 leading-relaxed">
                          {selectedProperty.description}
                        </p>
                      </div>
                    )}

                    {/* Pricing */}
                    <div className="bg-gray-50 rounded-xl p-4">
                      <h4 className="text-sm font-semibold text-gray-900 mb-3">Pricing</h4>
                      <div className="space-y-2 text-sm">
                        {selectedProperty.base_nightly_rate && (
                          <div className="flex justify-between">
                            <span className="text-gray-600">Nightly Rate</span>
                            <span className="font-semibold">
                              {selectedProperty.currency || 'GBP'} {selectedProperty.base_nightly_rate.toFixed(2)}
                            </span>
                          </div>
                        )}
                        {selectedProperty.cleaning_fee && (
                          <div className="flex justify-between">
                            <span className="text-gray-600">Cleaning Fee</span>
                            <span className="font-semibold">
                              {selectedProperty.currency || 'GBP'} {selectedProperty.cleaning_fee.toFixed(2)}
                            </span>
                          </div>
                        )}
                        {selectedProperty.service_fee && (
                          <div className="flex justify-between">
                            <span className="text-gray-600">Service Fee</span>
                            <span className="font-semibold">
                              {selectedProperty.currency || 'GBP'} {selectedProperty.service_fee.toFixed(2)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-gray-200 bg-gray-50">
                  <button
                    onClick={handleSelect}
                    className="w-full py-3 bg-rose-600 text-white rounded-xl font-semibold hover:bg-rose-700 transition-colors"
                  >
                    Select This Property
                  </button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-500">
                <div className="text-center">
                  <Home className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                  <p>Select a property to view details</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default function BookingModal({ isOpen, onClose, onSuccess, booking }: BookingModalProps) {
  const { user, profile, brand } = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [properties, setProperties] = useState<any[]>([]);
  const [loadingProperties, setLoadingProperties] = useState(true);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('');
  const [selectedProperty, setSelectedProperty] = useState<any | null>(null);
  const [showPropertyBrowser, setShowPropertyBrowser] = useState(false);
  
  // --- Form State ---
  const [activeSection, setActiveSection] = useState<string | null>('guest'); // guest, dates, finance, ops

  // 1. Guest Info
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const fullName = `${firstName} ${lastName}`.trim();
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneCode, setPhoneCode] = useState('+44');
  const [language, setLanguage] = useState('English');
  const [guestNotes, setGuestNotes] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  
  // Customer selection
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [showCustomerBrowser, setShowCustomerBrowser] = useState(false);
  const [useExistingCustomer, setUseExistingCustomer] = useState(false);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [saveAsCustomer, setSaveAsCustomer] = useState(false); // Toggle to save guest as customer
  const [guestCountry, setGuestCountry] = useState(''); // Country for guest

  // 2. Dates & Logistics
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: undefined,
    to: undefined
  });
  const [showDateRangePicker, setShowDateRangePicker] = useState(false);
  const dateRangePickerRef = useRef<HTMLDivElement>(null);
  const [arrivalTimeEstimated, setArrivalTimeEstimated] = useState('');
  const [arrivalTimeConfirmed, setArrivalTimeConfirmed] = useState('');
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  const [pets, setPets] = useState(0);
  const [checkInMethod, setCheckInMethod] = useState('');
  const [arrivalNotes, setArrivalNotes] = useState('');

  // 3. Financials
  const [currency, setCurrency] = useState(''); // Will be updated by useEffect when brand loads, or user must select
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [deposit, setDeposit] = useState(0);
  const [nightlyRate, setNightlyRate] = useState(0);
  const [cleaningFee, setCleaningFee] = useState(0);
  const [serviceFee, setServiceFee] = useState(0);

  // 4. Operations
  const [bookingStatus, setBookingStatus] = useState('requested');
  const [housekeepingStatus, setHousekeepingStatus] = useState('pending');
  const [internalNotes, setInternalNotes] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [bookingImages, setBookingImages] = useState<{ name: string; url: string }[]>([]);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const openFilePicker = () => {
    if (uploadingImages) return;
    if (fileInputRef.current) {
      // Allow selecting the same file again by resetting the value
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  // Blocked dates validation
  const [showBlockedDatesWarning, setShowBlockedDatesWarning] = useState(false);
  const [blockedDatesInfo, setBlockedDatesInfo] = useState<{ dates: string[]; canOverride: boolean }>({ dates: [], canOverride: true });

  // Checkout link state
  const [checkoutLink, setCheckoutLink] = useState<string | null>(null);
  const [isCreatingCheckoutLink, setIsCreatingCheckoutLink] = useState(false);
  const [showCheckoutLinkModal, setShowCheckoutLinkModal] = useState(false);

  // --- Calculations ---
  
  // Calculate Nights
  const calculateNights = () => {
    if (!dateRange?.from || !dateRange?.to) return 0;
    const start = new Date(dateRange.from);
    const end = new Date(dateRange.to);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
    return diffDays > 0 ? diffDays : 0;
  };

  const nights = calculateNights();
  const subtotal = nightlyRate * nights;
  const total = subtotal + cleaningFee + serviceFee;

  // Update currency from brand's default_currency when brand loads or modal opens (for new bookings)
  useEffect(() => {
    if (isOpen && !booking && brand?.default_currency) {
      setCurrency(brand.default_currency);
    }
  }, [isOpen, booking, brand?.default_currency]);

  // Close date range picker when clicking outside
  useEffect(() => {
    if (!showDateRangePicker) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (dateRangePickerRef.current && !dateRangePickerRef.current.contains(target)) {
        setShowDateRangePicker(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showDateRangePicker]);

  // Fetch properties when modal opens
  useEffect(() => {
    const fetchProperties = async () => {
      if (!profile?.brand_id) {
        setLoadingProperties(false);
        return;
      }

      try {
        setLoadingProperties(true);
        const { data, error } = await (supabase as any)
          .from('properties')
          .select('*')
          .eq('brand_id', profile.brand_id)
          .order('property_name', { ascending: true });

        if (error) throw error;
        
        setProperties(data || []);
        
        // Auto-select first property if available and none selected
        if (data && data.length > 0 && !selectedPropertyId) {
          const firstProp = data[0] as any;
          setSelectedPropertyId(firstProp.id);
          setSelectedProperty(firstProp);
          setNightlyRate(firstProp.base_nightly_rate || 0);
          setCleaningFee(firstProp.cleaning_fee || 0);
          setServiceFee(firstProp.service_fee || 0);
          setCurrency(firstProp.currency || brand?.default_currency || '');
        }
      } catch (error) {
        console.error('Error fetching properties:', error);
        toast({
          title: 'Error',
          description: 'Failed to load properties',
          variant: 'destructive'
        });
      } finally {
        setLoadingProperties(false);
      }
    };

    if (isOpen && profile?.brand_id) {
      fetchProperties();
    }
  }, [isOpen, profile?.brand_id]);

  // Load booking data when editing
  useEffect(() => {
    // Reset blocked-date warning whenever modal is closed or reopened
    if (!isOpen) {
      setShowBlockedDatesWarning(false);
      setBlockedDatesInfo({ dates: [], canOverride: true });
    }

    if (booking && isOpen) {
      setFirstName(booking.guest_first_name || '');
      setLastName(booking.guest_last_name || '');
      setEmail(booking.guest_email || '');
      setPhone(booking.guest_phone || '');
      setPhoneCode(booking.guest_country_code || '+44');
      setLanguage(booking.guest_language || 'English');
      setGuestNotes(booking.guest_notes || '');
      setSpecialRequests(booking.special_requests || '');
      setGuestCountry(booking.guest_country || '');
      
      // Set date range from booking
      if (booking.check_in_date && booking.check_out_date) {
        setDateRange({
          from: new Date(booking.check_in_date),
          to: new Date(booking.check_out_date)
        });
      } else if (booking.check_in_date) {
        setDateRange({
          from: new Date(booking.check_in_date),
          to: undefined
        });
      } else {
        setDateRange({ from: undefined, to: undefined });
      }
      setArrivalTimeEstimated(booking.arrival_time_estimated || '');
      setArrivalTimeConfirmed(booking.arrival_time_confirmed || '');
      setAdults(booking.guests_adults || 1);
      setChildren(booking.guests_children || 0);
      setInfants(booking.guests_infants || 0);
      setPets(booking.guests_pets || 0);
      setCheckInMethod(booking.check_in_method || '');
      setArrivalNotes(booking.arrival_notes || '');
      
      setCurrency(booking.currency || brand?.default_currency || '');
      setPaymentStatus(booking.payment_status || 'pending');
      setPaymentMethod(booking.payment_method || '');
      setDeposit(booking.security_deposit_amount || 0);
      setNightlyRate(booking.subtotal_nightly ? booking.subtotal_nightly / (booking.nights || 1) : 0);
      setCleaningFee(booking.cleaning_fee || 0);
      setServiceFee(booking.service_fee || 0);
      
      setBookingStatus(booking.status || 'requested');
      setHousekeepingStatus(booking.housekeeping_status || 'pending');
      setInternalNotes(booking.internal_notes || '');
      const bookingTags = Array.isArray(booking.tags) ? booking.tags : [];
      const textTags = bookingTags.filter((t: any) => typeof t === 'string');
      const imageTags = bookingTags
        .filter((t: any) => t && typeof t === 'object' && (t.type === 'image') && t.url)
        .map((t: any) => ({ name: t.name || 'Image', url: t.url }));

      setTagsText(textTags.join(', '));
      setBookingImages(imageTags);
      setMarketingConsent(booking.marketing_consent || false);
      
      // Load customer_id if exists
      if (booking.customer_id) {
        setSelectedCustomerId(booking.customer_id);
        setUseExistingCustomer(true);
      }
      
      setSelectedPropertyId(booking.property_id || '');
      if (booking.property) {
        setSelectedProperty(booking.property);
      }
    } else if (!booking && isOpen) {
      // Reset form for new booking
      setShowBlockedDatesWarning(false);
      setBlockedDatesInfo({ dates: [], canOverride: true });
      setFirstName('');
      setLastName('');
      setEmail('');
      setPhone('');
      setPhoneCode('+44');
      setLanguage('English');
      setGuestNotes('');
      setSpecialRequests('');
      setGuestCountry('');
      setSaveAsCustomer(false);
      
      // Set default date range (today to tomorrow)
      const today = new Date();
      const tomorrow = new Date(Date.now() + 86400000);
      setDateRange({
        from: today,
        to: tomorrow
      });
      setShowDateRangePicker(false);
      setArrivalTimeEstimated('');
      setArrivalTimeConfirmed('');
      setAdults(1);
      setChildren(0);
      setInfants(0);
      setPets(0);
      setCheckInMethod('');
      setArrivalNotes('');
      
      setCurrency(brand?.default_currency || '');
      setPaymentStatus('pending');
      setPaymentMethod('');
      setDeposit(0);
      
      setBookingStatus('requested');
      setHousekeepingStatus('pending');
      setInternalNotes('');
      setTagsText('');
    setBookingImages([]);
      setMarketingConsent(false);
      
      // Reset customer selection
      setSelectedCustomerId(null);
      setUseExistingCustomer(false);
      setSaveAsCustomer(false);
      setGuestCountry('');
    }
  }, [booking, isOpen]);

  // Update property rates when property changes
  useEffect(() => {
    if (selectedPropertyId && properties.length > 0) {
      const property = properties.find((p: any) => p.id === selectedPropertyId) as any;
      if (property) {
        setSelectedProperty(property);
        setNightlyRate(property.base_nightly_rate || 0);
        setCleaningFee(property.cleaning_fee || 0);
        setServiceFee(property.service_fee || 0);
        setCurrency(property.currency || brand?.default_currency || '');
      }
    }
  }, [selectedPropertyId, properties]);

  // Handle property selection from browser
  const handlePropertySelect = (property: any) => {
    setSelectedPropertyId(property.id);
    setSelectedProperty(property);
    setNightlyRate(property.base_nightly_rate || 0);
    setCleaningFee(property.cleaning_fee || 0);
    setServiceFee(property.service_fee || 0);
        setCurrency(property.currency || brand?.default_currency || '');
  };

  const getPropertyImage = (property: any) => {
    if (!property) return 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?q=80&w=300&auto=format&fit=crop';
    if (property.images && Array.isArray(property.images) && property.images.length > 0) {
      return property.images[0];
    }
    if (property.primary_image) {
      return property.primary_image;
    }
    return 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?q=80&w=300&auto=format&fit=crop';
  };

  const removeImage = async (index: number) => {
    const img = bookingImages[index];
    if (!img) return;

    // Attempt to remove from storage if URL matches our bucket path
    const parts = img.url.split('/storage/v1/object/public/propertyimage/');
    if (parts.length === 2) {
      const filePath = parts[1];
      try {
        const { error } = await (supabase as any)
          .storage
          .from('propertyimage')
          .remove([filePath]);
        if (error) {
          console.warn('Storage delete failed (will still remove locally):', error);
        }
      } catch (err) {
        console.warn('Storage delete error (will still remove locally):', err);
      }
    }

    setBookingImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleImageUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const maxImages = 10;
    const maxSize = 4 * 1024 * 1024; // 4MB

    if (bookingImages.length + files.length > maxImages) {
      toast({
        title: 'Upload limit',
        description: `You can upload up to ${maxImages} images.`,
        variant: 'destructive',
      });
      return;
    }

    const oversize = files.find((f) => f.size > maxSize);
    if (oversize) {
      toast({
        title: 'File too large',
        description: `${oversize.name} exceeds 4MB limit.`,
        variant: 'destructive',
      });
      return;
    }

    setUploadingImages(true);
    try {
      const uploaded: { name: string; url: string }[] = [];
      for (const file of files) {
        const ext = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const path = `${profile?.brand_id || profile?.id || 'public'}/${fileName}`;

        const { data, error } = await (supabase as any)
          .storage
          .from('propertyimage')
          .upload(path, file, { cacheControl: '3600', upsert: false });

        if (error) {
          console.error('Upload error:', error);
          toast({ title: 'Upload failed', description: error.message, variant: 'destructive' });
          continue;
        }

        const { data: publicData } = (supabase as any)
          .storage
          .from('propertyimage')
          .getPublicUrl(data.path);

        if (publicData?.publicUrl) {
          uploaded.push({ name: file.name, url: publicData.publicUrl });
        }
      }

      if (uploaded.length > 0) {
        setBookingImages((prev) => {
          const merged = [...prev, ...uploaded];
          return merged.slice(0, maxImages);
        });
        toast({ title: 'Images uploaded', description: `${uploaded.length} image(s) added.` });
      }
    } finally {
      setUploadingImages(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Check if dates overlap with blocked dates
  const checkBlockedDates = (property: any, checkInDate: Date | string, checkOutDate: Date | string): { hasConflict: boolean; blockedDates: string[] } => {
    if (!property || !property.blackout_dates || !Array.isArray(property.blackout_dates) || property.blackout_dates.length === 0) {
      return { hasConflict: false, blockedDates: [] };
    }

    if (!checkInDate || !checkOutDate) {
      return { hasConflict: false, blockedDates: [] };
    }

    const checkIn = checkInDate instanceof Date ? checkInDate : new Date(checkInDate);
    const checkOut = checkOutDate instanceof Date ? checkOutDate : new Date(checkOutDate);
    const blockedDates: string[] = [];

    // Check each blocked date range
    for (const blocked of property.blackout_dates) {
      if (!blocked.start) continue;
      
      const blockedStart = new Date(blocked.start);
      const blockedEnd = blocked.end ? new Date(blocked.end) : blockedStart;
      
      // Check if booking dates overlap with blocked dates
      // Overlap occurs if: checkIn <= blockedEnd && checkOut >= blockedStart
      if (checkIn <= blockedEnd && checkOut >= blockedStart) {
        const startStr = blockedStart.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
        const endStr = blockedEnd.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
        if (blockedStart.getTime() === blockedEnd.getTime()) {
          blockedDates.push(startStr);
        } else {
          blockedDates.push(`${startStr} - ${endStr}`);
        }
      }
    }

    return { hasConflict: blockedDates.length > 0, blockedDates };
  };

  // Handle create checkout link
  const handleCreateCheckoutLink = async () => {
    if (!selectedPropertyId) {
      toast({
        title: 'Validation Error',
        description: 'Please select a property',
        variant: 'destructive'
      });
      return;
    }

    if (!dateRange?.from || !dateRange?.to) {
      toast({
        title: 'Validation Error',
        description: 'Please select check-in and check-out dates',
        variant: 'destructive'
      });
      return;
    }

    if (!firstName || !lastName) {
      toast({
        title: 'Validation Error',
        description: 'Please enter guest first and last name',
        variant: 'destructive'
      });
      return;
    }

    if (!profile?.brand_id) {
      toast({
        title: 'Error',
        description: 'Brand ID is required',
        variant: 'destructive'
      });
      return;
    }

    setIsCreatingCheckoutLink(true);

    try {
      // Prepare booking data for temp table
      const bookingData: any = {
        property_id: selectedPropertyId,
        brand_id: profile.brand_id,
        user_id: user?.id || null,
        
        // Guest info
        guest_first_name: firstName,
        guest_last_name: lastName,
        guest_full_name: fullName,
        guest_email: email || null,
        guest_phone: phone || null,
        guest_country_code: phoneCode || null,
        guest_language: (language || '').toLowerCase() === 'english' ? 'en' : (language || '').toLowerCase().substring(0, 2),
        guest_notes: guestNotes || null,
        special_requests: specialRequests || null,
        customer_id: selectedCustomerId || null, // Link to customer if known
        
        // Dates
        check_in_date: dateRange?.from ? new Date(dateRange.from).toISOString().split('T')[0] : null,
        check_out_date: dateRange?.to ? new Date(dateRange.to).toISOString().split('T')[0] : null,
        arrival_time_estimated: arrivalTimeEstimated || null,
        arrival_time_confirmed: arrivalTimeConfirmed || null,
        check_in_method: checkInMethod || null,
        arrival_notes: arrivalNotes || null,
        
        // Guests
        guests_adults: Number(adults) || 0,
        guests_children: Number(children) || 0,
        guests_infants: Number(infants) || 0,
        guests_pets: Number(pets) || 0,
        
        // Financials
        currency: currency,
        payment_status: paymentStatus.toLowerCase(),
        payment_method: paymentMethod || null,
        subtotal_nightly: Number(subtotal) || 0,
        cleaning_fee: Number(cleaningFee) || 0,
        service_fee: Number(serviceFee) || 0,
        security_deposit_amount: Number(deposit) || 0,
        ratepaid: Number(total) || 0,
        
        // Status
        status: bookingStatus.toLowerCase(),
        housekeeping_status: housekeepingStatus.toLowerCase(),
        
        // Operations
        internal_notes: internalNotes || null,
        tags: (tagsText ? tagsText.split(',').map(t => t.trim()).filter(t => t) : []),
        marketing_consent: marketingConsent,
      };

      // Insert into propertybooking_temp table
      const { data, error } = await (supabase as any)
        .from('propertybooking_temp')
        .insert([bookingData])
        .select()
        .single();

      if (error) throw error;

      // Generate checkout link
      const link = `https://spenspay.spensit.com/propertybooking/${profile.brand_id}/${data.id}`;
      setCheckoutLink(link);
      setShowCheckoutLinkModal(true);

      toast({
        title: 'Success',
        description: 'Checkout link created successfully',
      });
    } catch (error: any) {
      console.error('Error creating checkout link:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to create checkout link',
        variant: 'destructive'
      });
    } finally {
      setIsCreatingCheckoutLink(false);
    }
  };

  // Copy link to clipboard
  const handleCopyLink = async () => {
    if (!checkoutLink) return;
    
    try {
      await navigator.clipboard.writeText(checkoutLink);
      toast({
        title: 'Copied',
        description: 'Checkout link copied to clipboard',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to copy link',
        variant: 'destructive'
      });
    }
  };

  // Share link
  const handleShareLink = async () => {
    if (!checkoutLink) return;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Property Booking Checkout',
          text: 'Complete your booking payment',
          url: checkoutLink,
        });
      } catch (error: any) {
        if (error.name !== 'AbortError') {
          toast({
            title: 'Error',
            description: 'Failed to share link',
            variant: 'destructive'
          });
        }
      }
    } else {
      // Fallback to copy if share is not available
      handleCopyLink();
    }
  };

  // Handle save booking
  const handleSaveBooking = async (overrideBlocked = false) => {
    if (!selectedPropertyId) {
      toast({
        title: 'Validation Error',
        description: 'Please select a property',
        variant: 'destructive'
      });
      return;
    }

    if (!dateRange?.from || !dateRange?.to) {
      toast({
        title: 'Validation Error',
        description: 'Please select check-in and check-out dates',
        variant: 'destructive'
      });
      return;
    }

    if (!firstName || !lastName) {
      toast({
        title: 'Validation Error',
        description: 'Please enter guest first and last name',
        variant: 'destructive'
      });
      return;
    }

    // Check for blocked dates if not overriding
    if (!overrideBlocked && selectedProperty && dateRange?.from && dateRange?.to) {
      const blockedCheck = checkBlockedDates(selectedProperty, dateRange.from, dateRange.to);
      if (blockedCheck.hasConflict) {
        setBlockedDatesInfo({ dates: blockedCheck.blockedDates, canOverride: true });
        setShowBlockedDatesWarning(true);
        return;
      }
    }

    setIsSubmitting(true);

    try {
      // If saveAsCustomer toggle is checked, create/update customer from guest info
      let finalCustomerId = selectedCustomerId;
      
      if (saveAsCustomer && !selectedCustomerId && firstName && lastName && (email || phone) && profile?.brand_id) {
        // Create new customer from guest information
        try {
          const customerData = {
            customer_name: fullName,
            email_address: email || null,
            phone_number: phone ? `${phoneCode}${phone}` : null,
            brand_id: profile.brand_id,
            billing_address: null,
            delivery_address: null,
            currency: currency || brand?.default_currency || 'USD',
            total_purchases: 0,
            due_amount: 0,
            paid_amount: 0,
            pending_amount: 0,
          };

          const { data: newCustomer, error: customerError } = await supabase
            .from('clientcustomers')
            .insert([customerData])
            .select()
            .single();

          if (!customerError && newCustomer) {
            finalCustomerId = newCustomer.id;
            setSelectedCustomerId(newCustomer.id);
            toast({
              title: 'Customer Created',
              description: 'Guest has been saved as a customer in the database',
            });
          } else if (customerError) {
            console.error('Error creating customer:', customerError);
            toast({
              title: 'Warning',
              description: 'Booking will be saved but customer creation failed',
              variant: 'destructive'
            });
          }
        } catch (error) {
          console.error('Error creating customer:', error);
          toast({
            title: 'Warning',
            description: 'Booking will be saved but customer creation failed',
            variant: 'destructive'
          });
        }
      }

    // Normalize payload to align with property_bookings schema (avoids generated columns and type mismatches)
    const bookingData: any = {
      property_id: selectedPropertyId,
      brand_id: profile?.brand_id,
      user_id: user?.id || null,
      
      // Guest info
      guest_first_name: firstName,
      guest_last_name: lastName,
      guest_full_name: fullName,
      guest_email: email || null,
      guest_phone: phone || null,
      guest_country_code: phoneCode || null,
      guest_language: (language || '').toLowerCase() === 'english' ? 'en' : (language || '').toLowerCase().substring(0, 2),
      guest_notes: guestNotes || null,
      special_requests: specialRequests || null,
      guest_country: guestCountry || null,
      customer_id: finalCustomerId || null, // Link to customer if known
      
      // Dates (ensure date-only strings for Supabase date columns)
      check_in_date: dateRange?.from ? new Date(dateRange.from).toISOString().split('T')[0] : null,
      check_out_date: dateRange?.to ? new Date(dateRange.to).toISOString().split('T')[0] : null,
      arrival_time_estimated: arrivalTimeEstimated || null,
      arrival_time_confirmed: arrivalTimeConfirmed || null,
      check_in_method: checkInMethod || null,
      arrival_notes: arrivalNotes || null,
      
      // Guests (total_guests is generated in DB, do not send)
      guests_adults: Number(adults) || 0,
      guests_children: Number(children) || 0,
      guests_infants: Number(infants) || 0,
      guests_pets: Number(pets) || 0,
      
      // Financials (coerce to numbers)
      currency: currency,
      payment_status: paymentStatus.toLowerCase(),
      payment_method: paymentMethod || null,
      subtotal_nightly: Number(subtotal) || 0,
      cleaning_fee: Number(cleaningFee) || 0,
      service_fee: Number(serviceFee) || 0,
      security_deposit_amount: Number(deposit) || 0,
      ratepaid: Number(total) || 0,
      
      // Status
      status: bookingStatus.toLowerCase(),
      housekeeping_status: housekeepingStatus.toLowerCase(),
      
      // Operations
      internal_notes: internalNotes || null,
      tags: (tagsText ? tagsText.split(',').map(t => t.trim()).filter(t => t) : []),
      marketing_consent: marketingConsent,
    };

      if (booking) {
        // Update existing booking
        const { error } = await (supabase as any)
          .from('property_bookings')
          .update(bookingData)
          .eq('id', booking.id);

        if (error) throw error;
        
        toast({
          title: 'Success',
          description: 'Booking updated successfully',
        });
      } else {
        // Create new booking
        const { error } = await (supabase as any)
          .from('property_bookings')
          .insert([bookingData]);

        if (error) throw error;
        
        toast({
          title: 'Success',
          description: 'Booking created successfully',
        });
      }

      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Error saving booking:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to save booking',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format Date Helper
  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return '--';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  // Get currency symbol using CurrencyContext
  const getCurrencySymbol = (curr: string) => {
    return CURRENCY_SYMBOLS[curr] || '$';
  };

  const toggleSection = (section: string) => {
    setActiveSection(activeSection === section ? null as any : section);
  };

  // Helper Component for Guest Stepper
  const GuestCounter = ({ label, value, onChange, min = 0 }: {
    label: string;
    value: number;
    onChange: (value: number) => void;
    min?: number;
  }) => (
    <div className="flex items-center justify-between p-3 border border-gray-200 rounded-2xl bg-gray-50/50">
      <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">{label}</span>
      <div className="flex items-center gap-3">
        <button 
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          className="w-8 h-8 flex items-center justify-center rounded-full bg-white border border-gray-200 text-gray-600 hover:border-rose-600 hover:text-rose-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <span className="w-4 text-center font-semibold text-gray-900">{value}</span>
        <button 
          onClick={() => onChange(value + 1)}
          className="w-8 h-8 flex items-center justify-center rounded-full bg-white border border-gray-200 text-gray-600 hover:border-rose-600 hover:text-rose-600 transition-colors shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );

  // --- Options Arrays ---
  const phoneCodeOptions = [
    { label: '+44 (UK)', value: '+44' },
    { label: '+1 (US)', value: '+1' },
    { label: '+61 (AU)', value: '+61' },
    { label: '+33 (FR)', value: '+33' },
  ];

  const languageOptions = [
    { label: 'English', value: 'English' },
    { label: 'Spanish', value: 'Spanish' },
    { label: 'French', value: 'French' },
    { label: 'German', value: 'German' },
    { label: 'Mandarin', value: 'Mandarin' },
  ];

  const checkInOptions = [
    { label: 'Meet & Greet', value: 'Meet & Greet' },
    { label: 'Keybox', value: 'Keybox' },
    { label: 'Smart Lock', value: 'Smart Lock' },
    { label: 'Reception', value: 'Reception' },
  ];

  // Use currency options from CurrencyContext
  // Filter out ILS (Israeli Shekel) from currency options
  const currencyOptions = CURRENCY_OPTIONS
    .filter(option => option.value !== 'ILS')
    .map(option => ({
      label: `${option.value} (${option.symbol})`,
      value: option.value
    }));

  const paymentMethodOptions = [
    { label: 'Credit Card (Stripe)', value: 'Stripe' },
    { label: 'Bank Transfer', value: 'Bank' },
    { label: 'Cash', value: 'Cash' },
    { label: 'PayPal', value: 'PayPal' },
  ];

  const bookingStatusOptions = [
    { label: 'Requested', value: 'Requested' },
    { label: 'Confirmed', value: 'Confirmed' },
    { label: 'Cancelled', value: 'Cancelled' },
    { label: 'Completed', value: 'Completed' },
  ];

  const housekeepingOptions = [
    { label: 'Pending', value: 'Pending' },
    { label: 'Scheduled', value: 'Scheduled' },
    { label: 'Cleaned', value: 'Cleaned' },
    { label: 'Inspected', value: 'Inspected' },
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-white">
      <div className="min-h-screen bg-white text-gray-900 font-sans pb-20 md:pb-0">
        {/* Header / Modal Top Bar */}
        <header className="sticky top-0 bg-white z-50 border-b border-gray-100">
          <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
            <div className="flex items-center">
              <button 
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors -ml-2 mr-4"
                aria-label="Go back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-xl md:text-2xl font-semibold">
                {booking ? 'Edit Booking' : 'New Booking Request'}
              </h1>
            </div>
            <div className="flex gap-3">
               <button 
                 onClick={onClose}
                 className="hidden sm:block px-6 py-2.5 rounded-full border border-gray-300 font-semibold text-sm hover:bg-gray-50 transition-colors"
               >
                 Cancel
               </button>
              <button 
                onClick={() => handleSaveBooking()}
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-full bg-rose-600 text-white font-semibold text-sm hover:bg-rose-700 shadow-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                 {isSubmitting ? 'Saving...' : booking ? 'Update Booking' : 'Confirm Booking'}
               </button>
            </div>
          </div>
        </header>

      <main className="max-w-7xl mx-auto px-4 pt-8 md:pt-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.2fr_0.8fr] gap-12 lg:gap-24 max-w-6xl">
          
          {/* Left Column: Data Entry Steps */}
          <div className="space-y-8">
            
            {/* Property Selection */}
            <section className="border border-gray-200 rounded-3xl p-6 shadow-sm">
              <h2 className="text-xl font-semibold mb-4">Property Selection</h2>
              {loadingProperties ? (
                <div className="text-sm text-gray-500">Loading properties...</div>
              ) : (
                <button
                  onClick={() => setShowPropertyBrowser(true)}
                  className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between text-left hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    {selectedProperty && (
                      <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-gray-200">
                        <img
                          src={getPropertyImage(selectedProperty)}
                          alt={selectedProperty.property_name || 'Property'}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      {selectedProperty ? (
                        <>
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {selectedProperty.property_name || 'Unnamed Property'}
                          </p>
                          {(selectedProperty.city || selectedProperty.country) && (
                            <p className="text-xs text-gray-500 truncate">
                              {selectedProperty.city}
                              {selectedProperty.country && `, ${selectedProperty.country}`}
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="text-sm text-gray-400">Click to select a property...</p>
                      )}
                    </div>
                  </div>
                  <Search className="w-5 h-5 text-gray-400 flex-shrink-0 ml-2" />
                </button>
              )}
            </section>
            
            {/* CARD 1: Guest Information */}
            <section className="border border-gray-200 rounded-3xl p-6 shadow-sm">
              <div 
                className="flex justify-between items-start cursor-pointer"
                onClick={() => toggleSection('guest')}
              >
                <h2 className="text-xl font-semibold">1. Guest Information</h2>
                {activeSection === 'guest' ? <ChevronUp /> : <ChevronDown />}
              </div>

              {activeSection === 'guest' && (
                <div className="mt-6 space-y-5 animate-in slide-in-from-top-2 duration-200">
                  {/* Customer Selection Toggle */}
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200">
                    <div className="flex items-center gap-3">
                      <Switch
                        id="useExistingCustomer"
                        checked={useExistingCustomer}
                        onCheckedChange={(checked) => {
                          setUseExistingCustomer(checked);
                          if (!checked) {
                            setSelectedCustomerId(null);
                          }
                        }}
                      />
                      <label htmlFor="useExistingCustomer" className="text-sm font-medium text-gray-700 cursor-pointer">
                        Select from existing customers
                      </label>
                    </div>
                    {useExistingCustomer && (
                      <button
                        onClick={() => setShowCustomerBrowser(true)}
                        className="px-4 py-2 bg-rose-600 text-white rounded-lg text-sm font-medium hover:bg-rose-700 transition-colors flex items-center gap-2"
                      >
                        <Users className="w-4 h-4" />
                        Browse Customers
                      </button>
                    )}
                  </div>
                  
                  {selectedCustomerId && (
                    <div className="p-3 bg-green-50 border border-green-200 rounded-xl flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Check className="w-5 h-5 text-green-600" />
                        <span className="text-sm text-green-800 font-medium">Customer selected from database</span>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedCustomerId(null);
                          setFirstName('');
                          setLastName('');
                          setEmail('');
                          setPhone('');
                        }}
                        className="text-xs text-green-700 hover:text-green-900 underline"
                      >
                        Clear
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">First Name *</label>
                      <input 
                        type="text" 
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Last Name *</label>
                      <input 
                        type="text" 
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Full Name (Auto)</label>
                    <input 
                      type="text" 
                      value={fullName}
                      readOnly
                      className="w-full p-3 bg-gray-100 text-gray-500 rounded-xl border-transparent cursor-not-allowed"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Email</label>
                    <input 
                      type="email" 
                      placeholder="guest@example.com" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent" 
                    />
                  </div>

                  <div className="grid grid-cols-[100px_1fr] gap-4">
                     <div className="space-y-1.5">
                       <CustomSelect 
                         label="Code"
                         value={phoneCode}
                         onChange={setPhoneCode}
                         options={phoneCodeOptions}
                       />
                     </div>
                     <div className="space-y-1.5">
                       <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Phone</label>
                       <input 
                         type="tel" 
                         value={phone}
                         onChange={(e) => setPhone(e.target.value)}
                         className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent" 
                       />
                     </div>
                  </div>

                  <div className="space-y-1.5">
                    <CustomSelect 
                      label="Language"
                      value={language}
                      onChange={(value: string) => setLanguage(value)}
                      options={languageOptions}
                      icon={Globe}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <CustomSelect 
                      label="Country"
                      value={guestCountry}
                      onChange={(value: string) => setGuestCountry(value)}
                      options={countryOptions}
                      icon={MapPin}
                      placeholder="Select country..."
                    />
                  </div>

                  {/* Save as Customer Toggle */}
                  {!useExistingCustomer && !selectedCustomerId && (
                    <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-xl border border-blue-200">
                      <Switch
                        id="saveAsCustomer"
                        checked={saveAsCustomer}
                        onCheckedChange={setSaveAsCustomer}
                      />
                      <label htmlFor="saveAsCustomer" className="text-sm font-medium text-gray-700 cursor-pointer flex-1">
                        Save guest
                      </label>
                    </div>
                  )}

                  <div className="space-y-1.5">
                     <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Guest Notes</label>
                     <textarea 
                       rows={2} 
                       value={guestNotes}
                       onChange={(e) => setGuestNotes(e.target.value)}
                       className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent resize-none" 
                       placeholder="Notes..." 
                     />
                  </div>

                  <div className="space-y-1.5">
                     <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Special Requests</label>
                     <textarea 
                       rows={2} 
                       value={specialRequests}
                       onChange={(e) => setSpecialRequests(e.target.value)}
                       className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent resize-none" 
                       placeholder="Requests..." 
                     />
                  </div>
                </div>
              )}
            </section>

            {/* CARD 2: Booking Logistics */}
            <section className="border border-gray-200 rounded-3xl p-6 shadow-sm">
               <div 
                className="flex justify-between items-start cursor-pointer"
                onClick={() => toggleSection('dates')}
              >
                <h2 className="text-xl font-semibold">2. Booking Dates & Details</h2>
                {activeSection === 'dates' ? <ChevronUp /> : <ChevronDown />}
              </div>

               {activeSection === 'dates' && (
                <div className="mt-6 space-y-5 animate-in slide-in-from-top-2 duration-200">
                   {/* Date Range Picker */}
                   <div className="space-y-1.5">
                     <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Check-in & Check-out *</label>
                     <div className="relative" ref={dateRangePickerRef}>
                       <button
                         type="button"
                         onClick={() => setShowDateRangePicker(!showDateRangePicker)}
                         className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-left flex items-center justify-between hover:bg-gray-100 transition-colors"
                       >
                         <div className="flex items-center gap-2">
                           <CalendarIcon className="w-4 h-4 text-gray-400" />
                           <span className={dateRange?.from && dateRange?.to ? 'text-gray-900' : 'text-gray-400'}>
                             {dateRange?.from && dateRange?.to
                               ? `${dateRange.from.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} - ${dateRange.to.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
                               : dateRange?.from
                               ? dateRange.from.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                               : 'Select check-in and check-out dates'}
                           </span>
                         </div>
                         <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showDateRangePicker ? 'rotate-180' : ''}`} />
                       </button>
                       {showDateRangePicker && (
                         <div className="absolute top-full left-0 mt-2 bg-white rounded-2xl border border-gray-200 p-4 z-[9999] shadow-xl">
                           <Calendar
                             mode="range"
                             selected={dateRange}
                             onSelect={(range) => {
                               setDateRange(range);
                               // Close calendar when range is complete
                               if (range?.from && range?.to) {
                                 setShowDateRangePicker(false);
                               }
                             }}
                             numberOfMonths={2}
                             className="rounded-md"
                           />
                         </div>
                       )}
                     </div>
                   </div>

                   <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Est. Arrival</label>
                        <input 
                          type="time" 
                          value={arrivalTimeEstimated}
                          onChange={(e) => setArrivalTimeEstimated(e.target.value)}
                          className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200" 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Conf. Arrival</label>
                        <input 
                          type="time" 
                          value={arrivalTimeConfirmed}
                          onChange={(e) => setArrivalTimeConfirmed(e.target.value)}
                          className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200" 
                        />
                      </div>
                   </div>

                   {/* Guest Counts */}
                   <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1 block">Guest Selection</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <GuestCounter 
                          label="Adults" 
                          value={adults} 
                          onChange={setAdults} 
                          min={1} 
                        />
                        <GuestCounter 
                          label="Children" 
                          value={children} 
                          onChange={setChildren} 
                          min={0} 
                        />
                        <GuestCounter 
                          label="Infants" 
                          value={infants} 
                          onChange={setInfants} 
                          min={0} 
                        />
                        <GuestCounter 
                          label="Pets" 
                          value={pets} 
                          onChange={setPets} 
                          min={0} 
                        />
                      </div>
                   </div>

                   <div className="space-y-1.5">
                     <CustomSelect 
                       label="Check-in Method"
                       value={checkInMethod}
                       onChange={(value: string) => setCheckInMethod(value)}
                       options={checkInOptions}
                     />
                   </div>
                   
                   <div className="space-y-1.5">
                     <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Arrival Notes</label>
                     <textarea 
                       rows={2} 
                       value={arrivalNotes}
                       onChange={(e) => setArrivalNotes(e.target.value)}
                       className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 resize-none" 
                       placeholder="Flight details..." 
                     />
                   </div>
                </div>
               )}
            </section>

             {/* CARD 3: Pricing & Payment */}
            <section className="border border-gray-200 rounded-3xl p-6 shadow-sm">
               <div 
                className="flex justify-between items-start cursor-pointer"
                onClick={() => toggleSection('finance')}
              >
                <h2 className="text-xl font-semibold">3. Pricing & Payment</h2>
                {activeSection === 'finance' ? <ChevronUp /> : <ChevronDown />}
              </div>

              {activeSection === 'finance' && (
                <div className="mt-6 space-y-5 animate-in slide-in-from-top-2 duration-200">
                   <div className="space-y-1.5">
                      <CustomSelect 
                        label="Currency"
                        value={currency}
                        onChange={(value: string) => setCurrency(value)}
                        options={currencyOptions}
                      />
                   </div>
                   
                   <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Subtotal</label>
                        <input type="number" readOnly value={subtotal.toFixed(2)} className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Cleaning</label>
                        <input type="number" readOnly value={cleaningFee.toFixed(2)} className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Service</label>
                        <input type="number" readOnly value={serviceFee.toFixed(2)} className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200" />
                      </div>
                       <div className="space-y-1.5">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Deposit</label>
                        <input 
                          type="number" 
                          placeholder="0.00" 
                          value={deposit}
                          onChange={(e) => setDeposit(parseFloat(e.target.value) || 0)}
                          className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200" 
                        />
                      </div>
                   </div>

                   <div className="p-4 bg-gray-50 rounded-xl flex justify-between items-center">
                      <span className="font-bold text-gray-700">Total Amount</span>
                      <span className="font-bold text-xl text-black">{currency === 'EUR' ? '€' : '$'}{total.toFixed(2)}</span>
                   </div>

                   <div className="space-y-1.5">
                      <CustomSelect 
                        label="Payment Method"
                        value={paymentMethod}
                        onChange={(value: string) => setPaymentMethod(value)}
                        options={paymentMethodOptions}
                        placeholder="Select method..."
                      />
                   </div>
                   
                   <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Payment Status</label>
                      <div className="flex gap-2">
                         {[
                           { label: 'Pending', value: 'pending' },
                           { label: 'Paid', value: 'paid' },
                           { label: 'Partial', value: 'partial' },
                           { label: 'Refunded', value: 'refunded' },
                           { label: 'Failed', value: 'failed' }
                         ].map(status => (
                           <button 
                            key={status.value} 
                            onClick={() => setPaymentStatus(status.value)}
                            className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${paymentStatus === status.value ? 'bg-black text-white border-black' : 'bg-white border-gray-200 hover:bg-gray-50'}`}
                           >
                             {status.label}
                           </button>
                         ))}
                      </div>
                   </div>

                   {/* Create Checkout Link Section */}
                   <div className="pt-4 border-t border-gray-200">
                      <button
                        type="button"
                        onClick={handleCreateCheckoutLink}
                        disabled={isCreatingCheckoutLink}
                        className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-rose-600 text-white rounded-xl font-semibold hover:bg-rose-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <LinkIcon className="w-4 h-4" />
                        {isCreatingCheckoutLink ? 'Creating Link...' : 'Create Checkout Link'}
                      </button>
                   </div>
                </div>
              )}
            </section>

             {/* CARD 4: Operations */}
             <section className="border border-gray-200 rounded-3xl p-6 shadow-sm">
               <div 
                className="flex justify-between items-start cursor-pointer"
                onClick={() => toggleSection('ops')}
              >
                <h2 className="text-xl font-semibold">4. Operations & Management</h2>
                {activeSection === 'ops' ? <ChevronUp /> : <ChevronDown />}
              </div>

               {activeSection === 'ops' && (
                  <div className="mt-6 space-y-5 animate-in slide-in-from-top-2 duration-200">
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                           <CustomSelect 
                             label="Booking Status"
                             value={bookingStatus}
                             onChange={(value: string) => setBookingStatus(value)}
                             options={bookingStatusOptions}
                           />
                        </div>
                         <div className="space-y-1.5">
                           <CustomSelect 
                             label="Housekeeping"
                             value={housekeepingStatus}
                             onChange={(value: string) => setHousekeepingStatus(value)}
                             options={housekeepingOptions}
                           />
                        </div>
                     </div>

                     <div className="space-y-1.5">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Internal Notes</label>
                        <textarea 
                          rows={2} 
                          value={internalNotes}
                          onChange={(e) => setInternalNotes(e.target.value)}
                          className="w-full p-3 bg-amber-50 rounded-xl border border-amber-100 text-amber-900 resize-none placeholder-amber-800/40" 
                          placeholder="Staff only notes..." 
                        />
                     </div>
                     
                     <div className="space-y-1.5">
                         <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Tags</label>
                         <div className="flex gap-2 p-3 bg-gray-50 rounded-xl border border-gray-200">
                            <Tag className="w-4 h-4 text-gray-400 mt-1" />
                            <input 
                              type="text" 
                              placeholder="Add tags (comma separated)..." 
                              value={tagsText}
                              onChange={(e) => setTagsText(e.target.value)}
                              className="bg-transparent w-full focus:outline-none text-sm" 
                            />
                         </div>
                     </div>

                     <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Booking Images</label>
                          <span className="text-[11px] text-gray-400">Up to 10 images, max 4MB each</span>
                        </div>
                        <div className="p-3 rounded-xl border border-dashed border-gray-300 bg-gray-50">
                          <div className="flex items-center justify-between gap-3">
                            <div className="text-sm text-gray-600">
                              Upload images to attach to this booking (stored in Supabase storage).
                            </div>
                            <button
                              type="button"
                              onClick={openFilePicker}
                              disabled={uploadingImages}
                              className="px-3 py-2 rounded-full bg-black text-white text-xs font-semibold hover:bg-gray-800 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                              {uploadingImages ? 'Uploading...' : 'Select from device'}
                            </button>
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept="image/*"
                              multiple
                              className="hidden"
                              onChange={(e) => handleImageUpload(e.target.files)}
                              disabled={uploadingImages}
                            />
                          </div>

                          {bookingImages.length > 0 && (
                            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {bookingImages.map((img, idx) => (
                                <div key={idx} className="flex items-center justify-between p-2 bg-white rounded-lg border border-gray-200">
                                  <div className="flex items-center gap-2 overflow-hidden">
                                    <img src={img.url} alt={img.name} className="w-12 h-12 rounded-md object-cover bg-gray-100" />
                                    <span className="text-sm text-gray-700 truncate max-w-[160px]">{img.name}</span>
                                  </div>
                                  <button
                                    onClick={() => removeImage(idx)}
                                    className="p-1 rounded-full hover:bg-red-50 text-red-500 transition-colors"
                                  >
                                    <X size={14} />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                     <label className="flex items-center gap-3 cursor-pointer p-2 hover:bg-gray-50 rounded-lg transition-colors">
                        <input 
                          type="checkbox" 
                          checked={marketingConsent}
                          onChange={(e) => setMarketingConsent(e.target.checked)}
                          className="w-5 h-5 rounded border-gray-300 text-rose-600 focus:ring-rose-500" 
                        />
                        <span className="text-sm font-medium text-gray-700">Marketing Consent Received</span>
                     </label>
                  </div>
               )}
             </section>

          </div>

          {/* Right Column: Property Details & Live Summary */}
          <div className="relative hidden md:block">
            <div className="sticky top-24 space-y-6">
              
              {/* Property Card */}
              <div className="border border-gray-200 rounded-3xl p-6 shadow-sm bg-white">
                
                {/* Header: Image & Title */}
                {selectedProperty ? (
                  <div className="flex gap-4 mb-6">
                    <div className="w-28 h-28 bg-gray-200 rounded-2xl overflow-hidden flex-shrink-0 relative">
                      <img 
                        src={getPropertyImage(selectedProperty)} 
                        alt={selectedProperty.property_name || 'Property'} 
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex flex-col justify-between py-1 flex-1 min-w-0">
                      <div>
                        {selectedProperty.property_type && (
                          <p className="text-xs text-gray-500 mb-1">{selectedProperty.property_type}</p>
                        )}
                        <h3 className="font-semibold text-sm leading-tight text-gray-800">
                          {selectedProperty.property_name || 'Unnamed Property'}
                        </h3>
                        {(selectedProperty.city || selectedProperty.country) && (
                          <p className="text-xs text-gray-500 mt-1">
                            {selectedProperty.city}
                            {selectedProperty.country && `, ${selectedProperty.country}`}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-4 mb-6">
                    <div className="w-28 h-28 bg-gray-200 rounded-2xl overflow-hidden flex-shrink-0 relative flex items-center justify-center">
                      <Home className="w-8 h-8 text-gray-400" />
                    </div>
                    <div className="flex flex-col justify-between py-1">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">No property selected</p>
                        <h3 className="font-semibold text-sm leading-tight text-gray-800">
                          Select a property to view details
                        </h3>
                      </div>
                    </div>
                  </div>
                )}

                <hr className="border-gray-100 my-4" />

                {/* Booking Details Summary */}
                <div className="space-y-4 mb-6">
                   <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-semibold text-sm">Guest</h4>
                        <p className="text-sm text-gray-600">{fullName || 'No guest selected'}</p>
                      </div>
                      <span className="text-xs font-semibold bg-gray-100 px-2 py-1 rounded">
                        {booking ? 'Edit' : 'New'}
                      </span>
                   </div>
                   <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-semibold text-sm">Dates</h4>
                        <p className="text-sm text-gray-600">
                            {dateRange?.from && dateRange?.to
                              ? `${dateRange.from.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} – ${dateRange.to.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
                              : 'Not set'}
                        </p>
                      </div>
                      <button className="text-sm font-semibold underline hover:text-gray-600" onClick={() => toggleSection('dates')}>Change</button>
                   </div>
                   <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-semibold text-sm">Guests</h4>
                        <p className="text-sm text-gray-600">
                            {adults + children} guest{((adults+children) !== 1) ? 's' : ''} 
                            {(infants > 0 || pets > 0) && <span className="text-xs"> (+ extras)</span>}
                        </p>
                      </div>
                      <button className="text-sm font-semibold underline hover:text-gray-600" onClick={() => toggleSection('dates')}>Change</button>
                   </div>
                </div>

                <hr className="border-gray-100 my-4" />

                {/* Price Breakdown */}
                <div className="space-y-3 mb-4">
                  <h4 className="font-semibold text-sm">Price details</h4>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>{nights} nights x {getCurrencySymbol(currency)}{nightlyRate.toFixed(2)} {currency}</span>
                    <span>{getCurrencySymbol(currency)}{subtotal.toFixed(2)}</span>
                  </div>
                   <div className="flex justify-between text-sm text-gray-600">
                    <span>Cleaning Fee</span>
                    <span>{getCurrencySymbol(currency)}{cleaningFee.toFixed(2)}</span>
                  </div>
                   <div className="flex justify-between text-sm text-gray-600">
                    <span>Service Fee</span>
                    <span>{getCurrencySymbol(currency)}{serviceFee.toFixed(2)}</span>
                  </div>
                </div>

                <hr className="border-gray-100 my-4" />

                {/* Total */}
                <div className="flex justify-between items-end">
                  <span className="font-semibold text-base underline decoration-dotted cursor-pointer">Total <span className="uppercase text-xs font-bold ml-1">{currency}</span></span>
                  <span className="font-bold text-lg">{getCurrencySymbol(currency)}{total.toFixed(2)} {currency}</span>
                </div>
                 <div className="mt-2 flex justify-end">
                   <span className={`text-xs font-semibold px-2 py-1 rounded ${paymentStatus === 'paid' ? 'text-green-600 bg-green-50' : 'text-amber-600 bg-amber-50'}`}>
                    Payment {paymentStatus.charAt(0).toUpperCase() + paymentStatus.slice(1)}
                   </span>
                 </div>

              </div>
            </div>
          </div>
        </div>
      </main>
      </div>

      {/* Property Browser Modal */}
      <PropertyBrowserModal
        isOpen={showPropertyBrowser}
        onClose={() => setShowPropertyBrowser(false)}
        onSelect={handlePropertySelect}
        properties={properties}
        selectedPropertyId={selectedPropertyId}
      />

      {/* Customer Browser */}
      <CustomerBrowser
        isOpen={showCustomerBrowser}
        onClose={() => setShowCustomerBrowser(false)}
        onSelectCustomer={(customer) => {
          // Populate guest fields from selected customer
          const nameParts = (customer.customer_name || '').split(' ');
          setFirstName(nameParts[0] || '');
          setLastName(nameParts.slice(1).join(' ') || '');
          setEmail(customer.email_address || '');
          setPhone(customer.phone_number || '');
          // Extract phone code if available (assuming format like +44...)
          if (customer.phone_number && customer.phone_number.startsWith('+')) {
            const codeMatch = customer.phone_number.match(/^\+(\d{1,3})/);
            if (codeMatch) {
              setPhoneCode(`+${codeMatch[1]}`);
              setPhone(customer.phone_number.substring(codeMatch[0].length));
            }
          }
          setSelectedCustomerId(customer.id);
          setShowCustomerBrowser(false);
          toast({
            title: 'Customer Selected',
            description: `Guest information populated from ${customer.customer_name || 'customer'}`,
          });
        }}
        title="Select Customer for Booking"
      />

      {/* Blocked Dates Warning Popup */}
      {showBlockedDatesWarning && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                <AlertCircle className="w-6 h-6 text-amber-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-gray-900 mb-2">Blocked Dates Warning</h3>
                <p className="text-sm text-gray-600 mb-4">
                  The selected dates overlap with blocked dates for this property:
                </p>
                <div className="space-y-2 mb-4">
                  {blockedDatesInfo.dates.map((date, index) => (
                    <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                      <CalendarIcon className="w-4 h-4 text-gray-500" />
                      <span className="text-sm font-medium text-gray-900">{date}</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-gray-500">
                  You can override this restriction and book these dates anyway.
                </p>
              </div>
            </div>
            
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => {
                  setShowBlockedDatesWarning(false);
                  setBlockedDatesInfo({ dates: [], canOverride: true });
                }}
                className="px-6 py-2.5 rounded-full border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              {blockedDatesInfo.canOverride && (
                <button
                  onClick={() => {
                    setShowBlockedDatesWarning(false);
                    handleSaveBooking(true);
                  }}
                  className="px-6 py-2.5 rounded-full bg-black text-white font-semibold hover:bg-gray-800 transition-colors"
                >
                  Override & Book
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Checkout Link Modal */}
      {showCheckoutLinkModal && checkoutLink && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-start gap-4 flex-1">
                <div className="w-12 h-12 rounded-full bg-rose-100 flex items-center justify-center flex-shrink-0">
                  <LinkIcon className="w-6 h-6 text-rose-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Checkout Link Created</h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Share this link with your guest to complete their booking payment.
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowCheckoutLinkModal(false);
                  setCheckoutLink(null);
                }}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Link Display */}
            <div className="mb-6">
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
                Checkout Link
              </label>
              <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl border border-gray-200">
                <input
                  type="text"
                  value={checkoutLink}
                  readOnly
                  className="flex-1 bg-transparent text-sm text-gray-900 focus:outline-none"
                />
                <button
                  onClick={handleCopyLink}
                  className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
                  title="Copy link"
                >
                  <Copy className="w-4 h-4 text-gray-600" />
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3">
              <button
                onClick={handleCopyLink}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-4 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
              >
                <Copy className="w-4 h-4" />
                Copy Link
              </button>
              <button
                onClick={handleShareLink}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-4 bg-rose-600 text-white rounded-xl font-semibold hover:bg-rose-700 transition-colors"
              >
                <Share2 className="w-4 h-4" />
                Share
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}