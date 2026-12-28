'use client';

import dayjs from 'dayjs';
import dayjstimezone from 'dayjs/plugin/timezone';
import dayjsutc from 'dayjs/plugin/utc';
import { useTranslations, useMessages } from 'next-intl';
import React, { useEffect, useState } from 'react';
import { useUserContext } from '../../components/UserContext';
import RaceModel from '../../models/RaceModel';
import CanceledBadge from '../Badges/CanceledBadge';
import NextBadge from '../Badges/NextBadge';
import TBCBadge from '../Badges/TBCBadge';
import RaceTR from '../Race/RaceTR';
import Toggle from '../Toggle/Toggle';

const config = require(`../../../_db/${process.env.NEXT_PUBLIC_SITE_KEY}/config.json`);

export interface RaceRow {
  isNextRace: boolean;
  hasOccured: boolean;
  shouldCollapsePastRaces: boolean;
  index: number;
  item: RaceModel;
  collapsed: boolean;
}

const Race = ({
  item,
  index,
  shouldCollapsePastRaces,
  hasOccured,
  isNextRace,
}: RaceRow) => {
  const t = useTranslations('All');
  const messages = useMessages() as any;
  const raceMessages = messages?.All?.races;
  const scheduleMessages = messages?.All?.schedule;

  let { timezone, timeFormat, collapsePastRaces, updateCollapsePastRaces } =
    useUserContext();
  const [collapsed, setCollapsed] = useState<Boolean>(!isNextRace);

  dayjs.extend(dayjsutc);
  dayjs.extend(dayjstimezone);

  useEffect(() => {
    setCollapsed(!isNextRace);
  }, []);

  const handleRowClick = (event: React.MouseEvent<HTMLTableRowElement>) => {
    setCollapsed(!collapsed);
  };

  // Translate race title or fall back to name
  const raceTitle =
    item.localeKey && raceMessages?.[item.localeKey]
      ? t(`races.${item.localeKey}`)
      : item.name;

  const featuredSessionKeys: Array<
    keyof NonNullable<RaceModel['sessions']>
  > = config.featuredSessions;
  const eventFeaturedSessions = featuredSessionKeys.filter(
    (session) => item.sessions?.[session],
  );
  const hasMultipleFeaturedEvents = eventFeaturedSessions.length !== 1;
  const featuredSessionKey = eventFeaturedSessions[0];
  const featuredSessionDate = featuredSessionKey
    ? item.sessions?.[featuredSessionKey]
    : undefined;

  var firstEventSessionKey = Object.keys(item.sessions)[0];
  var lastEventSessionKey = Object.keys(item.sessions)[
    Object.keys(item.sessions).length - 1
  ];

  const lastSessionLength = config.sessionLengths[lastEventSessionKey] || 120;
  const race: RaceRow = {
    isNextRace: isNextRace,
    hasOccured: dayjs(item.sessions[lastEventSessionKey]).add(lastSessionLength, 'minutes').isBefore(Date()),
    shouldCollapsePastRaces: shouldCollapsePastRaces,
    index,
    item: item,
    collapsed: !isNextRace,
  };

  return (
    <tbody
      id={item.slug}
      key={`${item.slug}-body`}
      className={`${rowClasses(race)} ${!collapsed ? 'divide-y divide-white/4' : ''}`}
    >
      <tr
        key={`${item.slug}-tr`}
        className="cursor-pointer"
        onClick={handleRowClick}
      >
        <td
          className="w-4 lg:w-8"
          headers={`${item.slug}-header toggle_header`}
        >
          <div className="relative left-2 lg:left-4 w-0">
            <Toggle collapsed={collapsed} />
          </div>
        </td>
        <th
          className={`flex p-4 flex justify-between lg:pr-8`}
          id={`${item.slug}-header`}
        >
          <div className={`${titleRowClasses(race)}`}>
            <div className={titleRowTextClasses(race)}>{raceTitle}</div>
          </div>
          {isNextRace && !item.tbc && !item.canceled && <NextBadge />}

          {item.tbc && <TBCBadge />}

          {item.canceled && <CanceledBadge />}
        </th>
        {!hasMultipleFeaturedEvents ? (
          <>
            <td
              className={`text-right md:text-left ${titleRowClasses(race)}`}
              headers={`date_header ${item.slug}-header`}
            >
              <span className={titleRowTextClasses(race)}>
                {collapsed &&
                  featuredSessionDate &&
                  dayjs(featuredSessionDate)
                    .tz(timezone)
                    .format('D MMM')}
              </span>
            </td>
            <td
              className={`${titleRowClasses(race)}`}
              headers={`time_header ${item.slug}-header`}
            >
              <div className="text-right md:text-left pr-2 md:pr-0">
                <span className={titleRowTextClasses(race)}>
                  {collapsed &&
                    featuredSessionDate &&
                    dayjs(featuredSessionDate)
                      .tz(timezone)
                      .format(timeFormat == 12 ? 'h:mm A' : 'HH:mm')}
                </span>
              </div>
            </td>
          </>
        ) : (
          <td className={`${titleRowClasses(race)}`}>
            <div className="text-right pr-2 md:pr-4">
              <span className={titleRowTextClasses(race)}>
                {item.sessions &&
                dayjs(item.sessions[firstEventSessionKey])
                  .tz(timezone)
                  .format('D MMM') !=
                  dayjs(item.sessions[lastEventSessionKey])
                    .tz(timezone)
                    .format('D MMM')
                  ? `${dayjs(item.sessions[firstEventSessionKey])
                      .tz(timezone)
                      .format('D MMM')} - ${dayjs(
                      item.sessions[lastEventSessionKey],
                    )
                      .tz(timezone)
                      .format('D MMM')}`
                  : `${dayjs(item.sessions[lastEventSessionKey])
                      .tz(timezone)
                      .format('D MMM')}`}
              </span>
            </div>
          </td>
        )}
      </tr>

      {sessionRows(race, collapsed)}
    </tbody>
  );

  function sessionRows(props: RaceRow, collapsed: Boolean) {
    if (Object.keys(props.item.sessions).length != 0) {
      var rows: React.ReactElement[] = [];

      var keys = Object.keys(props.item.sessions);

      keys.forEach(function (sessionKey, index) {
        // Translate session title or fallback to session key

        const sessionTitle = scheduleMessages?.[sessionKey]
          ? t(`schedule.${sessionKey}`)
          : sessionKey.replace(/./, (x) => x.toUpperCase());

        const sessionLength = config.sessionLengths[sessionKey] || 120;
        const hasOccured = dayjs(props.item.sessions[sessionKey])
          .add(sessionLength, 'minutes')
          .isBefore(Date());

        rows.push(
          <RaceTR
            key={`${props.item.localeKey}-${sessionKey}`}
            date={props.item.sessions[sessionKey]}
            isNextRace={isNextRace}
            sessionTitle={sessionTitle}
            collapsed={collapsed}
            hasMultipleFeaturedEvents={hasMultipleFeaturedEvents}
            hasOccured={hasOccured}
            isFeaturedSession={config.featuredSessions.includes(sessionKey)}
            event={props.item.name}
            eventLocaleKey={`races.${props.item.localeKey}`}
            slug={item.slug}
            index={index}
          />,
        );
      });

      return rows;
    } else {
      return <></>;
    }
  }

  function badgeColumnLayout(race: RaceModel) {
    var badges = [];

    if (race.tbc) {
      badges.push(<TBCBadge />);
    }

    if (race.canceled) {
      badges.push(<CanceledBadge />);
    }

    return badges;
  }

  function rowClasses(props: RaceRow) {
    var classes = '';
    if (props.index % 2 === 1) {
      classes += 'rounded bg-row-gray ';
    }

    // Fade out TBC races a little
    if (props.item.tbc) {
      classes += 'text-gray-300 ';
    }

    // Bold upcoming races
    let firstEventSessionKey = '';
    let lastEventSessionKey = '';

    if (props.item.sessions != null) {
      firstEventSessionKey = Object.keys(props.item.sessions)[0];

      lastEventSessionKey = Object.keys(props.item.sessions)[
        Object.keys(props.item.sessions).length - 1
      ];

      // Strikethrough past races
      if (props.hasOccured && !props.item.canceled) {
        classes += 'line-through text-gray-400 ';
      } else if (props.hasOccured && props.item.canceled) {
        classes += 'text-gray-400 ';
      } else {
        classes += 'text-white ';
      }

      if (props.hasOccured && props.shouldCollapsePastRaces) {
        classes += 'hidden';
      }
    } else {
      classes += 'text-white ';
    }

    return classes;
  }

  function titleRowClasses(props: RaceRow) {
    var classes = '';

    // Highlight Next Race
    if (props.isNextRace) {
      classes += 'text-yellow-600 ';
    }

    if (props.item.sessions != null) {
      lastEventSessionKey = Object.keys(props.item.sessions)[
        Object.keys(props.item.sessions).length - 1
      ];

      const titleSessionLength = config.sessionLengths[lastEventSessionKey] || 120;
      if (
        !dayjs(props.item.sessions[lastEventSessionKey])
          .add(titleSessionLength, 'minutes')
          .isBefore(Date()) &&
        !props.item.canceled
      ) {
        classes += 'font-semibold ';
      }
    }

    return classes;
  }

  function titleRowTextClasses(props: RaceRow) {
    var classes = '';

    // Strike out cancelled races
    if (props.item.canceled) {
      if (props.hasOccured) {
        classes += 'line-through text-gray-500 ';
      } else {
        classes += 'line-through text-gray-400 ';
      }
    }

    return classes;
  }
};

export default Race;
