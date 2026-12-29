// time|zone|description
const day=`00:01|Main Gate|Person loitering at main gate
00:04|Main Gate|Person still loitering at main gate
00:08|Main Gate|Person loitering near gate keypad
02:18|East Fence|Person climbing over east fence
04:00|Courtyard|Area clear, routine check
06:10|Courtyard|Stray dog crossing courtyard
07:05|Loading Bay|Area clear
08:15|Main Gate|Blue Ford F150 entering
09:00|Loading Bay|White delivery van arriving
09:40|Loading Bay|White delivery van parked
10:30|Courtyard|Two persons walking
11:15|East Fence|Routine fence check, clear
12:00|Garage|Blue Ford F150 spotted
12:10|Garage|Blue Ford F150 parked
13:20|Courtyard|Person walking dog
14:05|Loading Bay|Red truck unloading
15:30|Loading Bay|Unattended package on ground
15:45|Loading Bay|Unattended package still on ground
16:30|Courtyard|Area clear
17:45|Main Gate|Blue Ford F150 departing
19:00|Main Gate|Person exiting
20:30|Garage|Area clear
22:40|East Fence|Area clear
23:55|Main Gate|Area clear`;
const night=`23:10|East Fence|Black van with headlights on near fence
23:12|East Fence|Two persons near restricted fence
23:13|East Fence|Two persons moving along fence
23:20|Main Gate|Person loitering at gate
23:22|Main Gate|Person loitering at gate
23:30|Garage|Black van stopped near garage`;
const logistics=`08:00|Loading Bay|Red truck tag MH12AB1234 arriving
08:30|Loading Bay|Yellow forklift unloading
09:15|Main Gate|White delivery van tag MH14CD5678
10:00|Loading Bay|Blue truck parked
11:00|Garage|Yellow forklift parked
12:30|Main Gate|Red truck tag MH12AB1234 departing`;
export const scenarios:Record<string,string>={'24-Hour Perimeter Patrol':day,'Night Intrusion Emergency':night,'Daytime Logistics':logistics};
