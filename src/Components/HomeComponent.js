import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import './HomeComponent.css'
import { Drawer, IconButton, Icon, List, Tooltip } from 'rsuite';
import 'rsuite/dist/styles/rsuite-default.css';
import styled from '@emotion/styled'
import { Collection, Item } from 'japidb';

const storiesApi = new Collection('Stories', 'id');
const currentStoryId = new Item('currentStoryId', 0);

function countWords(str) {
    var matches = str.match(/[\w\d\’\'-]+/gi);
    return matches ? matches.length : 0;
}

const MenuToolbar = styled('ButtonToolbar')`
  position: absolute;
  margin-right: 30px;
  margin-top: 10px;
  right: 0;
`

export default function Home() {
    const [show, setShow] = useState(false)
    const [clickedTooltip, setClickedTooltip] = useState(null)
    const tooltipTimerRef = useRef(null)
    const [value, setValue] = useState('');
    const [rows, setRows] = useState(5);
    const [stories, setStories] = useState([])
    const [words, setWords] = useState(0)
    const maxRows = 1000;


    function handleChange(event) {
        const textareaLineHeight = 24;

        const previousRows = event.target.rows;

        const currentRows = ~~(event.target.scrollHeight / textareaLineHeight);

        if (currentRows === previousRows) {
            event.target.rows = currentRows;
        }

        if (currentRows >= maxRows) {
            event.target.rows = maxRows;
            event.target.scrollTop = event.target.scrollHeight;
        }

        const finalRows = rows > currentRows ? rows : currentRows < maxRows ? currentRows : maxRows

        if (currentStoryId.get() === 0) {
            const id = Math.floor(Date.now() / 1000)

            storiesApi.save({
                "id": id,
                "story": event.target.value,
                "rows": finalRows
            });

            currentStoryId.save(id)
        } else {
            storiesApi.save({
                "id": currentStoryId.get(),
                "story": event.target.value,
                "rows": finalRows
            })
        }

        setValue(event.target.value)
        setRows(finalRows)
        setStories(storiesApi.find())
        setWords(countWords(event.target.value))


    };

    useEffect(() => {

        //this code snippet is to save work from previous versions
        let tororu_value = localStorage.getItem("@tororu/value")
        let tororu_rows = localStorage.getItem("@tororu/rows")
        if (tororu_value) {
            const id = Math.floor(Date.now() / 1000)
            storiesApi.save({
                "id": id,
                "story": tororu_value,
                "rows": tororu_rows
            })

            currentStoryId.save(id)
            localStorage.removeItem("@tororu/value")
            localStorage.removeItem("@tororu/rows")
        }
        // end of code snippet

        let displayStory = storiesApi.get(currentStoryId.get())

        setValue(displayStory ? displayStory.story : '')
        setRows(displayStory ? displayStory.rows : 5)
        setWords(displayStory ? countWords(displayStory.story) : 0)

        setStories(storiesApi.find())
    }, [])

    const setCurrentStory = (id) => {
        currentStoryId.save(id);
        let displayStory = storiesApi.get(currentStoryId.get())
        let story = displayStory ? displayStory.story : ''
        setValue(story)
        setWords(countWords(story))
        let rows = displayStory ? displayStory.rows : 5
        setRows(rows)
        setStories(storiesApi.find())
        if (window.matchMedia("(max-width: 700px)").matches) {
            setShow(false)
        }
    }

    const removeStory = (id) => {
        if (id === currentStoryId.get()) startNewStory()
        storiesApi.remove(id)
        setStories(storiesApi.find())
    }

    const startNewStory = () => {
        currentStoryId.save(0);
        setValue('')
        setRows(5)
        setWords(0)
        if (window.matchMedia("(max-width: 700px)").matches) {
            setShow(false)
        }
    }

    useEffect(() => {
        return () => {
            if (tooltipTimerRef.current) {
                clearTimeout(tooltipTimerRef.current)
            }
        }
    }, [])

    const showClickTooltip = (event, placement = 'left', dismissOnMenuTransition = false) => {
        const target = event && (event.currentTarget || event.target)
        if (!target || typeof target.getBoundingClientRect !== 'function') return

        const rect = target.getBoundingClientRect()
        const x = placement === 'top' ? rect.left + rect.width / 2 : rect.left
        const y = placement === 'top' ? rect.top : rect.top + rect.height / 2

        setClickedTooltip({ x, y, placement, dismissOnMenuTransition })
        if (tooltipTimerRef.current) {
            clearTimeout(tooltipTimerRef.current)
        }
        tooltipTimerRef.current = setTimeout(() => {
            setClickedTooltip(null)
        }, 600)
    }

    const dismissMenuTransitionTooltip = () => {
        setClickedTooltip((current) => {
            if (current && current.dismissOnMenuTransition) {
                if (tooltipTimerRef.current) {
                    clearTimeout(tooltipTimerRef.current)
                    tooltipTimerRef.current = null
                }
                return null
            }
            return current
        })
    }

    const handleMenuClick = (event) => {
        showClickTooltip(event, 'left', true)
        setShow(true)
    }

    return (
        <div>
            <Menu
                show={show}
                setShow={setShow}
                setCurrentStory={setCurrentStory}
                stories={stories}
                startNewStory={startNewStory}
                removeStory={removeStory}
                showClickTooltip={showClickTooltip}
                onMenuTransitionEnd={dismissMenuTransitionTooltip}
            />
            <MenuToolbar data-test-id="menu-toolbar">
                <IconButton icon={<Icon icon="align-justify" className={'menuIcons'} />} appearance={'link'} onClick={handleMenuClick} />
            </MenuToolbar>
            {clickedTooltip && typeof document !== 'undefined' && createPortal(
                <Tooltip
                    visible
                    className={`placement-${clickedTooltip.placement}`}
                    style={{
                        position: 'fixed',
                        left: clickedTooltip.x,
                        top: clickedTooltip.y,
                        transform: clickedTooltip.placement === 'top'
                            ? 'translate(-50%, -100%)'
                            : 'translate(-100%, -50%)',
                        pointerEvents: 'none'
                    }}
                >
                    clicked
                </Tooltip>,
                document.body
            )}
            <span id="wordCounter">Words - {words}</span>
            
            <textarea
                rows={rows}
                value={value}
                placeholder={'Write!'}
                className={'textarea'}
                onChange={handleChange}
            />

        </div>

    );
}


const SMALL_SCREEN_QUERY = '(max-width: 768px)';

function getIsSmallScreen() {
    if (typeof window === 'undefined') return false;
    if (typeof window.matchMedia === 'function') {
        return window.matchMedia(SMALL_SCREEN_QUERY).matches;
    }
    return window.innerWidth <= 768;
}

function Menu({ show, setShow, setCurrentStory, stories, startNewStory, removeStory, showClickTooltip, onMenuTransitionEnd }) {
    const [isSmallScreen, setIsSmallScreen] = useState(getIsSmallScreen);

    useEffect(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
            const handleResize = () => setIsSmallScreen(window.innerWidth <= 768);
            window.addEventListener('resize', handleResize);
            return () => window.removeEventListener('resize', handleResize);
        }

        const mediaQuery = window.matchMedia(SMALL_SCREEN_QUERY);
        const handleChange = (event) => setIsSmallScreen(event.matches);

        setIsSmallScreen(mediaQuery.matches);
        if (mediaQuery.addEventListener) {
            mediaQuery.addEventListener('change', handleChange);
            return () => mediaQuery.removeEventListener('change', handleChange);
        }
        mediaQuery.addListener(handleChange);
        return () => mediaQuery.removeListener(handleChange);
    }, []);

    return (
        <div>
            <Drawer
                size={isSmallScreen ? 'md' : 'xs'}
                show={show}
                onHide={() => setShow(false)}
                onEntered={onMenuTransitionEnd}
                onExited={onMenuTransitionEnd}
                backdrop={false}
                placement={isSmallScreen ? 'bottom' : 'right'}
            >
                <Drawer.Header onHide={(event) => showClickTooltip(event, 'left', true)}>
                    <Drawer.Title>トロール (Tororu v1.5.0)</Drawer.Title>
                </Drawer.Header>
                <Drawer.Body>
                    <List bordered>
                        {stories.map((story, index) => {
                            return (
                                <List.Item key={story.id} index={index} >
                                    {story.story.slice(0, 35)}
                                    <IconButton icon={<Icon icon="right" className={'menuIcons'} />} onClick={() => setCurrentStory(story.id)} appearance="subtle" />
                                    <IconButton
                                        icon={<Icon icon="trash" className={'menuIcons'} />}
                                        onClick={(event) => {
                                            showClickTooltip(event, 'top')
                                            removeStory(story.id)
                                        }}
                                        appearance="subtle"
                                    />
                                </List.Item>
                            )
                        })}
                    </List>
                </Drawer.Body>
                <Drawer.Footer>
                    <IconButton
                        icon={<Icon icon="plus" className={'menuIcons'} />}
                        appearance={'link'}
                        onClick={(event) => {
                            showClickTooltip(event, 'left')
                            startNewStory()
                        }}
                    />

                </Drawer.Footer>
            </Drawer>
        </div>
    )
}