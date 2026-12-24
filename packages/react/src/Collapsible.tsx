'use client';
import type { APICollapsibleComponent, APICollapsibleItem } from 'discord-api-types/v10';
import React, { type ReactNode } from 'react';
import { isShown, PartText, pathProps, useEditing } from './editing.js';
import { Icon, WIDE_CHEVRON_ICON } from './icons.js';

export type CollapsibleProps = {
  component: APICollapsibleComponent;
  /** draws what is inside an item */
  renderItem: (item: APICollapsibleItem, path: string) => ReactNode;
  /** where it is in the JSON of the message, for an editor */
  path: string;
};

/** Items that open and close on their own, each one with components inside. */
export function Collapsible({ component, renderItem, path }: CollapsibleProps) {
  const editing = useEditing();
  return (
    <div className="dmsg-collapsible" {...pathProps(editing, path)}>
      {component.items?.map((item, i) => {
        const itemPath = `${path}.items.${i}`;
        const header = (
          <>
            <span className="dmsg-collapsible-text">
              <span className="dmsg-collapsible-label" {...pathProps(editing, `${itemPath}.label`)}>
                <PartText path={`${itemPath}.label`} value={item.label ?? ''}>
                  {item.label}
                </PartText>
              </span>
              {isShown(editing, item.description) && (
                <span className="dmsg-collapsible-description" {...pathProps(editing, `${itemPath}.description`)}>
                  <PartText path={`${itemPath}.description`} value={item.description}>
                    {item.description}
                  </PartText>
                </span>
              )}
            </span>
            <Icon className="dmsg-collapsible-chevron" paths={WIDE_CHEVRON_ICON} />
          </>
        );
        const panel = <div className="dmsg-collapsible-panel">{renderItem(item, itemPath)}</div>;

        // what is in a closed one is there to be edited, so only the chevron says how it starts
        if (editing) {
          const classes = ['dmsg-collapsible-item'];
          if (item.expanded) classes.push('dmsg-collapsible-item--expanded');
          return (
            <div key={i} className={classes.join(' ')} {...pathProps(editing, itemPath)}>
              <div className="dmsg-collapsible-header">{header}</div>
              {panel}
            </div>
          );
        }
        return (
          <details key={i} className="dmsg-collapsible-item" open={item.expanded}>
            <summary className="dmsg-collapsible-header">{header}</summary>
            {panel}
          </details>
        );
      })}
    </div>
  );
}
