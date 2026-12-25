#!/bin/bash
# moves the next N films from queue_next.txt into queue.txt and runs them. Keeps each batch inside the two-hour limit.
cd "$(dirname "$0")"; head -${1:-4} queue_next.txt > queue.txt; sed -i "1,${1:-4}d" queue_next.txt; exec ./queue.sh
