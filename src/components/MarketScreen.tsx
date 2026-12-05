/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Search, MapPin, PlusCircle, Star, Verified, Calendar, Clock, ShoppingBag, ArrowRight, Sparkles, Shirt, BookOpen, Footprints, X, Check, Home } from 'lucide-react';
import { User, Listing, Request, DEFAULT_GIG_CATEGORIES } from '../types';

interface MarketScreenProps {
  currentUser: User;
  listings: Listing[];
  requests: Request[];
  onOpenRequestModal: () => void;
  onOpenServiceModal: () => void;
  onOrderService: (listing: Listing) => void;
  onViewRequest: (request: Request) => void;
  onUpdateCampus: (newCampus: string) => void;
}

export default function MarketScreen({
  currentUser,
  listings,
  requests,
  onOpenRequestModal,
  onOpenServiceModal,
  onOrderService,
  onViewRequest,
  onUpdateCampus,
}: MarketScreenProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'services' | 'requests'>('services');
  const [isCampusSwitcherOpen, setIsCampusSwitcherOpen] = useState(false);
  const [tempCampus, setTempCampus] = useState(currentUser.campus || 'Legon Campus');
  const [locType, setLocType] = useState<'campus' | 'offcampus'>('campus');
  const [schoolSearch, setSchoolSearch] = useState('');
  const [selectedSchool, setSelectedSchool] = useState('');
  const [campusSpot, setCampusSpot] = useState('');
  const [offCampusAddr, setOffCampusAddr] = useState('');

  const SCHOOLS = [
    'University of Ghana, Legon',
    'Kwame Nkrumah University of Science & Technology (KNUST)',
    'University of Cape Coast (UCC)',
    'Ashesi University',
    'Ghana Institute of Management & Public Administration (GIMPA)',
    'University of Professional Studies (UPSA)',
    'Central University',
    'Accra Technical University',
    'Ho Technical University',
    'Koforidua Technical University',
    'Takoradi Technical University',
    'University for Development Studies (UDS)',
    'C.K. Tedam University of Technology & Applied Sciences',
    'University of Energy & Natural Resources (UENR)',
    'SD Dombo University of Business & Integrated Development Studies',
    'Valley View University',
    'Wisconsin International University College',
    'Regent University College of Science & Technology',
    'Methodist University',
    'Catholic University College of Ghana',
    'Pentecost University',
    'Zenith University College',
    'BlueCrest University College',
    'Lancaster University Ghana',
    'University of Media Arts & Communications (UniMAC)',
    'Ghana Communication Technology University (GCTU)',
    'University of Mines & Technology (UMaT)',
    'Ghana Institute of Journalism (GIJ)',
    'National Film & Television Institute (NAFTI)',
    'Accra Institute of Technology (AIT)',
  ];

  const CAMPUS_SPOTS = [
    'Main Library', 'Student Centre', 'Science Block',
    'Administration Building', 'Hostel / Hall Entrance',
    'Cafeteria / Canteen', 'Sports Complex',
    'Faculty of Engineering', 'Health Centre / Clinic',
  ];

  const OFF_CAMPUS_AREAS = [
    'East Legon, Accra', 'Adenta, Accra', 'Madina, Accra',
    'Kasoa, Central Region', 'Kumasi City Centre',
    'Ayeduase, Kumasi', 'Kotei, Kumasi',
    'Sakumono, Tema', 'Cape Coast Central',
  ];

  const getCategoryIcon = (id: string) => {
    switch (id) {
      case 'all': return <Sparkles className="w-3.5 h-3.5" />;
      case 'laundry': return <Shirt className="w-3.5 h-3.5" />;
      case 'academic': return <BookOpen className="w-3.5 h-3.5" />;
      case 'errands': return <Footprints className="w-3.5 h-3.5" />;
      case 'shopping': return <ShoppingBag className="w-3.5 h-3.5" />;
      default: return null;
    }
  };

  const categories = Array.from(new Set([
    { id: 'all', label: 'All Gigs' },
    ...DEFAULT_GIG_CATEGORIES.map((value) => ({ id: value, label: value.charAt(0).toUpperCase() + value.slice(1) })),
    ...listings.map((listing) => ({ id: listing.category, label: String(listing.category).charAt(0).toUpperCase() + String(listing.category).slice(1) })),
    ...requests.map((request) => ({ id: request.category, label: String(request.category).charAt(0).toUpperCase() + String(request.category).slice(1) })),
  ])).filter((category) => category.id && category.label);

  // Filter listings & requests
  const filteredListings = listings.filter((l) => {
    const matchesSearch = l.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          l.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || String(l.category).toLowerCase() === String(selectedCategory).toLowerCase();
    return matchesSearch && matchesCategory;
  });

  const filteredRequests = requests.filter((r) => {
    const matchesSearch = r.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          r.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || String(r.category).toLowerCase() === String(selectedCategory).toLowerCase();
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      {/* Search & Location Bar */}
      <section className="flex flex-col sm:flex-row gap-3 w-full" id="search-filter-section">
        <div className="relative flex-grow">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-secondary w-5 h-5" />
          <input
            className="w-full pl-11 pr-4 py-3 rounded-xl border border-outline-variant bg-brand-surface text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary font-sans text-sm transition-all"
            placeholder="Search for campus services (e.g. Laundry, Tutor, Moving help)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            type="text"
          />
        </div>
        <button 
          onClick={() => {
            setTempCampus(currentUser.campus || 'Legon Campus');
            setSelectedSchool('');
            setSchoolSearch('');
            setCampusSpot('');
            setOffCampusAddr('');
            setLocType('campus');
            setIsCampusSwitcherOpen(true);
          }}
          className="flex items-center justify-center gap-2 bg-secondary-container text-on-secondary-container px-6 py-3 rounded-xl font-semibold text-sm hover:bg-surface-container-highest active:scale-95 transition-all whitespace-nowrap"
        >
          <MapPin className="w-4 h-4 text-primary" />
          <span>{currentUser.campus || 'Legon Campus'}</span>
        </button>
      </section>

      {/* CTA Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary to-[#5b6eff] text-white p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-md shadow-primary/10">
        <div className="z-10 flex flex-col gap-2 text-center md:text-left">
          <h2 className="font-display font-bold text-2xl md:text-3xl tracking-tight">
            Need a hand on campus?
          </h2>
          <p className="text-sm opacity-90 max-w-md leading-relaxed">
            Post a gig request and let fellow campus students assist you with laundry, studying, deliveries, or quick errands.
          </p>
        </div>
        <div className="z-10 flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <button
            onClick={onOpenRequestModal}
            className="bg-white text-primary px-6 py-3.5 rounded-xl font-bold text-sm hover:bg-brand-bg transition-all w-full sm:w-auto shadow-lg flex items-center justify-center gap-2 active:scale-95 duration-100"
          >
            <PlusCircle className="w-4 h-4 fill-primary text-white" />
            <span>Request a Service</span>
          </button>
          <button
            onClick={onOpenServiceModal}
            className="bg-primary-dark/40 border border-white/35 text-white px-6 py-3.5 rounded-xl font-bold text-sm hover:bg-white/10 transition-all w-full sm:w-auto flex items-center justify-center gap-2 active:scale-95 duration-100"
          >
            <span>Post My Service</span>
          </button>
        </div>
        {/* Abstract decorative graphic */}
        <div className="absolute right-0 top-0 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
      </section>

      {/* Categories Chips Selection */}
      <section id="category-chips">
        <h3 className="font-display font-bold text-lg text-on-surface mb-3">Categories</h3>
        <div className="flex overflow-x-auto hide-scrollbar gap-2.5 pb-2">
            {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all active:scale-95 ${
                selectedCategory === cat.id
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-surface-container text-brand-secondary border border-outline-variant/30 hover:bg-surface-container-high'
              }`}
            >
              {getCategoryIcon(cat.id)}
              <span>{cat.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Feed Toggle Header */}
      <section className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
        <div className="flex gap-4">
          <button
            onClick={() => setViewMode('services')}
            className={`font-display font-bold text-lg pb-1 relative transition-all ${
              viewMode === 'services' ? 'text-primary' : 'text-brand-secondary hover:text-on-surface'
            }`}
          >
            Available Services
            {viewMode === 'services' && (
              <span className="absolute bottom-0 left-0 w-full h-0.5 bg-primary rounded-full" />
            )}
          </button>
          <button
            onClick={() => setViewMode('requests')}
            className={`font-display font-bold text-lg pb-1 relative transition-all ${
              viewMode === 'requests' ? 'text-primary' : 'text-brand-secondary hover:text-on-surface'
            }`}
          >
            Recent Gigs Requests
            {viewMode === 'requests' && (
              <span className="absolute bottom-0 left-0 w-full h-0.5 bg-primary rounded-full" />
            )}
          </button>
        </div>
        <span className="text-xs text-brand-secondary font-semibold">
          {viewMode === 'services' ? `${filteredListings.length} offers` : `${filteredRequests.length} gigs`}
        </span>
      </section>

      {/* Main Bento Grid Layout */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Primary Feed Column */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          {viewMode === 'services' ? (
            /* SERVICES LISTING FEED */
            filteredListings.length > 0 ? (
              filteredListings.map((listing) => (
                <div
                  key={listing.id}
                  className="bg-white rounded-2xl p-5 border border-outline-variant/40 hover:shadow-md transition-all flex flex-col sm:flex-row gap-5"
                >
                  {/* Service Card Thumbnail */}
                  <div className="w-full sm:w-36 h-36 rounded-xl overflow-hidden relative shrink-0 border border-outline-variant/20 bg-brand-bg flex items-center justify-center">
                    <img
                      src={listing.providerAvatar}
                      className="w-full h-full object-cover"
                      alt={listing.title}
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 bg-secondary-container text-on-secondary-container text-[10px] font-bold uppercase rounded-md">
                      {listing.category}
                    </span>
                  </div>

                  {/* Service Description Info */}
                  <div className="flex-grow flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <h4 className="font-display font-bold text-base text-on-surface hover:text-primary transition-colors leading-snug">
                          {listing.title}
                        </h4>
                        <div className="text-right whitespace-nowrap shrink-0 ml-2">
                          <span className="text-lg font-bold text-primary">₵{listing.price}</span>
                          <span className="text-xs text-brand-secondary">/{listing.rateType}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 mt-1 mb-2">
                        <span className="text-xs font-semibold text-on-surface-variant">by {listing.providerName}</span>
                        <span className="text-outline-variant text-[10px]">•</span>
                        <div className="flex items-center text-brand-tertiary">
                          <Star className="w-3.5 h-3.5 fill-brand-tertiary text-brand-tertiary" />
                          <span className="text-xs font-bold ml-0.5">{listing.providerRating}</span>
                        </div>
                        {listing.isVerified && (
                          <>
                            <span className="text-outline-variant text-[10px]">•</span>
                            <span className="flex items-center text-primary text-[10px] font-bold uppercase">
                              <Verified className="w-3 h-3 text-primary mr-0.5 fill-primary text-white" /> Verified
                            </span>
                          </>
                        )}
                      </div>

                      <p className="text-sm text-brand-secondary line-clamp-2 leading-relaxed">
                        {listing.description}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-4 pt-3 border-t border-outline-variant/20">
                      <div className="flex gap-2">
                        {listing.availability.map((avail, idx) => (
                          <span
                            key={idx}
                            className="bg-brand-bg text-brand-secondary text-[10px] font-bold px-2.5 py-1 rounded-md"
                          >
                            {avail}
                          </span>
                        ))}
                      </div>
                      <button
                        onClick={() => onOrderService(listing)}
                        className="bg-primary text-white px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-primary-dark transition-all flex items-center justify-center gap-1 active:scale-95"
                      >
                        <span>View & Book</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              /* EMPTY SERVICES FEED */
              <div className="bg-white p-12 text-center rounded-2xl border border-dashed border-outline-variant/60 flex flex-col items-center justify-center">
                <ShoppingBag className="w-12 h-12 text-outline-variant mb-4" />
                <h4 className="font-display font-bold text-base">No services found</h4>
                <p className="text-sm text-brand-secondary mt-1 max-w-sm">
                  We couldn't find any student services matching your current filters. Try resetting search or checking another category.
                </p>
              </div>
            )
          ) : (
            /* CLIENT GIG REQUESTS FEED */
            filteredRequests.length > 0 ? (
              filteredRequests.map((request) => (
                <div
                  key={request.id}
                  onClick={() => onViewRequest(request)}
                  className="bg-brand-container/50 hover:bg-brand-container rounded-2xl p-5 border border-outline-variant/30 hover:shadow-md transition-all cursor-pointer flex flex-col gap-3 group"
                >
                  <div className="flex justify-between items-start gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        className="w-10 h-10 rounded-full object-cover border border-outline-variant/30"
                        src={request.clientAvatar}
                        alt={request.clientName}
                      />
                      <div>
                        <p className="font-semibold text-sm text-on-surface leading-tight">
                          {request.clientName}
                        </p>
                        <p className="text-xs text-brand-secondary flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-primary" />
                          <span>{request.locationName}</span>
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-display font-bold text-lg text-primary">₵{request.budget}</span>
                      <p className="text-[10px] text-brand-secondary uppercase font-bold">Estimated Budget</p>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-display font-bold text-base text-on-surface group-hover:text-primary transition-colors">
                      {request.title}
                    </h4>
                    <p className="text-sm text-brand-secondary line-clamp-2 mt-1 leading-relaxed">
                      {request.description}
                    </p>
                  </div>

                  <div className="flex gap-2 items-center mt-2 pt-2 border-t border-outline-variant/20">
                    <span className="bg-white/80 border border-outline-variant/30 text-brand-secondary px-2.5 py-1 rounded-md text-[10px] font-bold uppercase">
                      {request.category}
                    </span>
                    <span className="bg-white/80 border border-outline-variant/30 text-brand-secondary px-2.5 py-1 rounded-md text-[10px] font-bold flex items-center gap-1">
                      <Clock className="w-3 h-3 text-brand-tertiary" />
                      <span>Urgency: {request.urgency}</span>
                    </span>
                    <span className="text-xs text-outline-variant ml-auto font-medium">{request.createdAt}</span>
                  </div>
                </div>
              ))
            ) : (
              /* EMPTY REQUESTS FEED */
              <div className="bg-white p-12 text-center rounded-2xl border border-dashed border-outline-variant/60 flex flex-col items-center justify-center">
                <Clock className="w-12 h-12 text-outline-variant mb-4" />
                <h4 className="font-display font-bold text-base">No requests active</h4>
                <p className="text-sm text-brand-secondary mt-1 max-w-sm">
                  There are currently no active peer requests in this category. Why not post a service and offer your help?
                </p>
              </div>
            )
          )}
        </div>

        {/* Sidebar Column: Top Providers */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <h3 className="font-display font-bold text-lg text-on-surface">Top Providers</h3>
          <div className="bg-white rounded-2xl p-5 border border-outline-variant/40 flex flex-col gap-4 shadow-sm">
            {listings.length === 0 ? (
              <div className="py-6 text-center text-xs text-brand-secondary font-medium">
                No service providers registered yet. Be the first to create a service gig!
              </div>
            ) : (
              // Extract unique providers from actual listings
              (() => {
                const providersMap: Record<string, { name: string; avatar: string; category: string; rating: number }> = {};
                listings.forEach(l => {
                  if (l.providerId && !providersMap[l.providerId]) {
                    providersMap[l.providerId] = {
                      name: l.providerName,
                      avatar: l.providerAvatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100",
                      category: l.category.charAt(0).toUpperCase() + l.category.slice(1) + " Pro",
                      rating: l.providerRating || 5.0
                    };
                  }
                });
                const topProviders = Object.values(providersMap).slice(0, 3);
                
                if (topProviders.length === 0) {
                  return (
                    <div className="py-6 text-center text-xs text-brand-secondary font-medium">
                      No active providers on the campus leaderboard.
                    </div>
                  );
                }

                return topProviders.map((provider, idx) => (
                  <div key={idx} className="flex items-center justify-between pb-3.5 border-b border-outline-variant/20 last:border-0 last:pb-0">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <img
                          className="w-11 h-11 rounded-xl object-cover border border-outline-variant/30"
                          src={provider.avatar}
                          alt={provider.name}
                        />
                        <span className="absolute -bottom-1 -right-1 bg-brand-success text-white rounded-full p-0.5 border border-white flex items-center justify-center">
                          <Verified className="w-2.5 h-2.5 fill-brand-success text-white" />
                        </span>
                      </div>
                      <div>
                        <p className="font-semibold text-sm text-on-surface leading-tight">{provider.name}</p>
                        <p className="text-xs text-brand-secondary">{provider.category}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-brand-tertiary bg-brand-tertiary/5 px-2 py-1 rounded-lg">
                      <Star className="w-3.5 h-3.5 fill-brand-tertiary text-brand-tertiary" />
                      <span className="text-xs font-bold">{provider.rating.toFixed(1)}</span>
                    </div>
                  </div>
                ));
              })()
            )}

            {listings.length > 0 && (
              <button className="w-full mt-2 py-2.5 bg-brand-bg text-primary hover:bg-surface-container-low font-bold text-xs rounded-xl border border-outline-variant/20 transition-all text-center">
                View Leaderboard
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Campus Selector Switcher Dialog Modal */}
      {isCampusSwitcherOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" id="campus-switcher-modal">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-outline-variant/10 animate-scale-in flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="p-6 border-b border-outline-variant/10 flex justify-between items-center bg-brand-surface shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg text-on-surface">Set Your Location</h3>
                  <p className="text-[10px] font-bold text-brand-secondary uppercase tracking-widest">Connect with peers nearby</p>
                </div>
              </div>
              <button onClick={() => setIsCampusSwitcherOpen(false)} className="p-1.5 hover:bg-brand-bg text-brand-secondary hover:text-on-surface rounded-full transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body — scrollable */}
            <div className="p-6 flex flex-col gap-4 overflow-y-auto custom-scrollbar">

              {/* On / Off campus toggle */}
              <div className="bg-brand-bg p-1 rounded-2xl border border-outline-variant/20 flex">
                <button
                  type="button"
                  onClick={() => setLocType('campus')}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${locType === 'campus' ? 'bg-primary text-white shadow-sm' : 'text-brand-secondary hover:text-on-surface'}`}
                >
                  🎓 On Campus
                </button>
                <button
                  type="button"
                  onClick={() => setLocType('offcampus')}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${locType === 'offcampus' ? 'bg-primary text-white shadow-sm' : 'text-brand-secondary hover:text-on-surface'}`}
                >
                  <Home className="w-3.5 h-3.5" /> Off Campus
                </button>
              </div>

              {locType === 'campus' ? (
                <>
                  {/* School search */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider">Select School</label>
                    <input
                      type="text"
                      placeholder="Search school name..."
                      value={schoolSearch}
                      onChange={(e) => setSchoolSearch(e.target.value)}
                      className="w-full p-3 bg-white border border-outline-variant/35 rounded-xl focus:ring-1 focus:ring-primary focus:border-primary outline-none text-xs font-semibold"
                    />
                    <div className="max-h-36 overflow-y-auto flex flex-col gap-1 mt-1 custom-scrollbar">
                      {SCHOOLS.filter(s => s.toLowerCase().includes(schoolSearch.toLowerCase())).map(school => (
                        <button
                          key={school}
                          type="button"
                          onClick={() => {
                            setSelectedSchool(school);
                            setSchoolSearch(school);
                            setCampusSpot('');
                            setTempCampus(school);
                          }}
                          className={`text-left px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                            selectedSchool === school
                              ? 'bg-primary/10 text-primary border border-primary/30'
                              : 'bg-white hover:bg-brand-bg border border-outline-variant/20 text-on-surface'
                          }`}
                        >
                          {school}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Campus spots */}
                  {selectedSchool && (
                    <div className="flex flex-col gap-2 animate-fade-in">
                      <label className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider">Campus Spot</label>
                      <div className="grid grid-cols-2 gap-2">
                        {CAMPUS_SPOTS.map(spot => (
                          <button
                            key={spot}
                            type="button"
                            onClick={() => {
                              setCampusSpot(spot);
                              setTempCampus(`${spot}, ${selectedSchool}`);
                            }}
                            className={`p-2 rounded-xl border text-[10px] font-bold transition-all text-left ${
                              campusSpot === spot
                                ? 'border-primary bg-primary/5 text-primary'
                                : 'border-outline-variant/30 bg-white text-brand-secondary hover:bg-brand-bg'
                            }`}
                          >
                            {spot}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                /* Off-campus */
                <div className="flex flex-col gap-3 animate-fade-in">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-brand-secondary ml-1">Street Address / Area</label>
                    <input
                      type="text"
                      value={offCampusAddr}
                      onChange={(e) => {
                        setOffCampusAddr(e.target.value);
                        setTempCampus(e.target.value);
                      }}
                      placeholder="e.g. 14 Boundary Road, East Legon, Accra"
                      className="w-full p-3.5 bg-white border border-outline-variant/35 rounded-xl focus:ring-1 focus:ring-primary focus:border-primary outline-none text-xs font-semibold"
                    />
                  </div>
                  <label className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider">Common Areas</label>
                  <div className="grid grid-cols-2 gap-2">
                    {OFF_CAMPUS_AREAS.map(area => (
                      <button
                        key={area}
                        type="button"
                        onClick={() => {
                          setOffCampusAddr(area);
                          setTempCampus(area);
                        }}
                        className={`p-2 rounded-xl border text-[10px] font-bold transition-all text-left ${
                          tempCampus === area
                            ? 'border-primary bg-primary/5 text-primary'
                            : 'border-outline-variant/30 bg-white text-brand-secondary hover:bg-brand-bg'
                        }`}
                      >
                        {area}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Confirm button */}
              <button
                onClick={() => {
                  const finalLocation = tempCampus.trim() || 'Legon Campus';
                  onUpdateCampus(finalLocation);
                  setIsCampusSwitcherOpen(false);
                }}
                disabled={!tempCampus.trim()}
                className="w-full py-3.5 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold text-sm transition-all shadow-md shadow-primary/10 flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50 mt-2"
              >
                <Check className="w-4 h-4" />
                <span>Confirm Location</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
