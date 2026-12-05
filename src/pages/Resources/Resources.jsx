import React, { useState, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import Fuse from 'fuse.js';

// 1. Direct local scoped style binding
import './Resources.css';

// 2. Load single data storage file
import resourceData from '../../data/resources.json';

// 3. Import component folders using clean index barrel paths
import ResourceCard from '../../components/ResourceCard';
import PageHero from '../../components/PageHero';
import FilterDashboard from '../../components/FilterDashboard'; // <-- Mounted generic controller
import UpdateBanner from '../../components/UpdateBanner';

export default function Resources() {
  const { t, i18n } = useTranslation();
  const [searchParams] = useSearchParams();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Capture incoming home page redirect query exactly once
  useEffect(() => {
    const urlQuery = searchParams.get('search');
    if (urlQuery) {
      setSearchQuery(urlQuery);
    }
  }, [searchParams]);
  
  // Parse active locale token strings down to match language keys inside JSON
  const currentLang = i18n.language || 'en';
  const rawBase = currentLang.split('-')[0];
  const descKey = `desc_${rawBase}`;

  // Initialize and memoize Fuse.js search settings
  const fuse = useMemo(() => {
    const options = {
      keys: [
        'name',
        'category',
        descKey,
        'location',
        'meeting_place',
        'meeting_time',
      ],
      threshold: 0.3,
      ignoreLocation: true
    };
    return new Fuse(resourceData, options);
  }, [descKey]);

  // Execute continuous conditional filtering pipelines
  const filteredResults = useMemo(() => {
    let results = resourceData;

    if (searchQuery.trim() !== '') {
      results = fuse.search(searchQuery).map(result => result.item);
    }

    if (selectedCategory !== 'All') {
      results = results.filter(item => {
        if (!item.category) return false;
        // Handle category whether it's a single string or an array of categories
        if (Array.isArray(item.category)) {
          return item.category.includes(selectedCategory);
        }
        return item.category === selectedCategory;
      });
    }

    return results;
  }, [searchQuery, selectedCategory, fuse]);

  // Dynamically assemble unique drop-down filter menus from data rows (handling arrays & duplicates)
  const uniqueCategories = useMemo(() => {
    const categoriesSet = new Set(
      resourceData
        .map(item => item.category)
        .flat() // Unpacks multi-value arrays (e.g. ["Food", "Housing"])
        .filter(Boolean) // Removes null or empty strings
    );
    return ['All', ...Array.from(categoriesSet)].sort((a, b) => {
      if (a === 'All') return -1;
      if (b === 'All') return 1;
      return a.localeCompare(b);
    });
  }, []);

  return (
    <>
      <PageHero 
        title={t('resources:page_title')} 
        subtitle={t('resources:page_subtitle')} 
      />
      
      {/* Bounded primary site container */}
      <main className="page-container">
        
        {/* REUSABLE SYSTEM CONTROLS DASHBOARD */}
        <FilterDashboard 
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          categories={uniqueCategories} // Passes deduplicated strings array perfectly!
          searchPlaceholder={t('resources:search_placeholder')}
          allCategoryLabel={t('resources:all_categories_label')}
          selectorType="dropdown" // Retains your existing layout appearance
          showSort={false}
        />

        {/* Clean Vertical Stack Container */}
        <div className="vertical-stack-container">
          {filteredResults.length > 0 ? (
            filteredResults.map((resource) => (
              <ResourceCard key={resource.id} resource={resource} descKey={descKey} />
            ))
          ) : (
            <div className="resources-empty-state">
              {t('resources:no_results')}
            </div>
          )}
        </div>
        
      </main>

      {/* Fixed Bottom Organization Update Banner */}
      <UpdateBanner />
    </>
  );
}