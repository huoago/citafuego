'use client';

import {InterfaceIcon} from '@/components/interface/icon';
import {useSiteLanguage} from '@/components/site-language';
import {HOME_SEARCH_EVENT,ui} from '@/lib/home-interaction-copy';

/* Phase A: the search entry point moves into the first viewport. The dialog
   itself stays in HomeQuickSearch, so there is only one command palette. */
export function HomeSearchTrigger({className}:{className?:string}){
  const language=useSiteLanguage();
  return <button type="button" className={className} onClick={()=>window.dispatchEvent(new Event(HOME_SEARCH_EVENT))}>
    <InterfaceIcon name="search"/><span>{ui[language].search}</span><kbd>Ctrl / ⌘ K</kbd>
  </button>;
}
