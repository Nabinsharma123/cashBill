'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { CalendarIcon, X } from 'lucide-react';
import dayjs from 'dayjs';

export default function DatePicker({
  value,
  onChange,
  placeholder,
  className,
  allowClear = false,
}: {
  value: string | undefined;
  onChange?: (date: string | undefined) => void;
  placeholder?: string;
  className?: string;
  allowClear?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant='outline'
          className={cn(
            'w-[220px] justify-between text-left font-normal',
            !value && 'text-muted-foreground',
            className
          )}
        >
          <span className="flex items-center truncate">
            <CalendarIcon className='mr-2 h-4 w-4 shrink-0' />
            {value ? (
              dayjs(value).format('MMM DD, YYYY')
            ) : (
              <span>{placeholder || 'Pick a date'}</span>
            )}
          </span>
          {allowClear && value && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onChange?.(undefined);
              }}
              className="ml-1 rounded-full p-0.5 hover:bg-muted text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className='w-auto p-0' align='start'>
        <Calendar
          mode='single'
          selected={value ? new Date(value) : undefined}
          onSelect={date => {
            onChange?.(date ? dayjs(date).format('YYYY-MM-DD') : undefined);
            setOpen(false);
          }}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}
