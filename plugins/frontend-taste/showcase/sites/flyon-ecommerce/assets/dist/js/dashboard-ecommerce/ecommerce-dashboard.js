'use strict'

window.addEventListener('load', () => {
  const tableEl = document.querySelector('#datatables-dashboard-products');
  if (tableEl && window.location.protocol === 'file:' && window.ECOMMERCE_PRODUCT_LIST) {
    try {
      const rawAttr = tableEl.getAttribute('data-datatable');
      if (rawAttr) {
        const parsed = JSON.parse(rawAttr);
        delete parsed.ajax;
        parsed.data = window.ECOMMERCE_PRODUCT_LIST.data;
        tableEl.setAttribute('data-datatable', JSON.stringify(parsed));
      }
    } catch (e) {}
  }
  // Product List Table
  const { dataTable } = new HSDataTable('#datatables-dashboard-products', {
    dom: 'B', // Required for buttons to work
    buttons: [
      {
        extend: 'copy',
        exportOptions: {
          columns: [1, 2, 3, 4, 5] // Columns to include (adjust indices as needed)
        }
      },
      {
        extend: 'csv',
        exportOptions: {
          columns: [1, 2, 3, 4, 5]
        }
      },
      {
        extend: 'excel',
        exportOptions: {
          columns: [1, 2, 3, 4, 5]
        }
      },
      {
        extend: 'pdf',
        exportOptions: {
          columns: [1, 2, 3, 4, 5]
        }
      },
      {
        extend: 'print',
        exportOptions: {
          columns: [1, 2, 3, 4, 5]
        }
      }
    ],
    columnDefs: [
      {
        target: 0, // For the checkbox column
        orderable: false,
        searchable: false,
        render: function (data, type, row) {
          return '<input type="checkbox" class="checkbox checkbox-sm checkbox-primary row-select-checkbox" data-datatable-row-selecting-individual="">'
        }
      },
      {
        target: 1,
        render: function (data, type, full, meta) {
          const product_name = full['product_name'] || data
          const product_brand = full['product_brand']
          const image = full['image']
          return `<div class="flex gap-3">
            <img src="${assetsPath}img/${layoutPath}/ecommerce-products/${image}" alt="Avatar" class="avatar rounded-full size-8">
             <div class="flex flex-col">
               <div class="text-nowrap text-base-content text-base font-medium">${product_name}</div>
               <div class="text-sm text-nowrap text-base-content">${product_brand}</div>
             </div>
          </div>`
        }
      },
      {
        target: 2,
        render: function (data, type, full, meta) {
          const categoryObj = {
            0: { title: 'Household' },
            1: { title: 'Office' },
            2: { title: 'Electronics' },
            3: { title: 'Shoes' },
            4: { title: 'Accessories' },
            5: { title: 'Game' }
          }

          const category = full['category']
          const categoryTitle = categoryObj[category]?.title || 'Unknown'

          const categoryBadgeObj = {
            Household:
              '<div class="avatar avatar-placeholder"><div class="bg-warning/10 size-7.5 rounded-full"><i class="icon-[tabler--briefcase] text-warning size-4.5"></i></div></div>',
            Office:
              '<div class="avatar avatar-placeholder"><div class="bg-info/10 size-7.5 rounded-full"><i class="icon-[tabler--home] text-info size-4.5"></i></div></div>',
            Electronics:
              '<div class="avatar avatar-placeholder"><div class="bg-error/10 size-7.5 rounded-full"><i class="icon-[tabler--headphones] text-error size-4.5"></i></div></div>',
            Shoes:
              '<div class="avatar avatar-placeholder"><div class="bg-success/10 size-7.5 rounded-full"><i class="icon-[tabler--run] text-success size-4.5"></i></div></div>',
            Accessories:
              '<div class="avatar avatar-placeholder"><div class="bg-secondary/10 size-7.5 rounded-full"><i class="icon-[tabler--device-watch-filled] text-secondary size-4.5"></i></div></div>',
            Game: '<div class="avatar avatar-placeholder"><div class="bg-primary/10 size-7.5 rounded-full"><i class="icon-[tabler--device-laptop] text-primary size-4.5"></i></div></div>'
          }

          return `<span class='flex items-center text-base-content text-base gap-4'>${categoryBadgeObj[categoryTitle] || ''}${categoryTitle}</span>`
        }
      },
      {
        target: 3,
        render: function (data, type, full, meta) {
          let stock = full['stock']
          let stockStatus = stock === 1 ? 'In_Stock' : 'Out_of_Stock'
          let checked = stock === 1 ? 'checked' : ''
          return `<input type="checkbox" class="switch switch-primary switch-sm" data-stock-status="${stockStatus}" ${checked} />`
        }
      },
      {
        target: 4,
        render: function (data, type, full, meta) {
          const sku = full['sku'] || data
          return `<div class="text-nowrap text-base">${data}</div>`;

        }
      },
      {
        target: 5,
        render: function (data, type, full, meta) {
          const price = full['price'] || data
          return `<div class="text-nowrap text-base">${data}</div>`;

        }
      },
      {
        target: 6,
        render: function (data, type, full, meta) {
          const qty = full['qty'] || data
          return `<div class="text-nowrap text-base">${data}</div>`;

        }
      },
      {
        target: 7,
        render: function (data, type, full, meta) {
          // Use the status value from the JSON
          let status = full['status']
          let badge = ''
          if (status === 1) {
            badge = '<span class="badge badge-soft badge-warning">Scheduled</span>'
          } else if (status === 2) {
            badge = '<span class="badge badge-soft badge-success">Publish</span>'
          } else if (status === 3) {
            badge = '<span class="badge badge-soft badge-error">Inactive</span>'
          } else {
            badge = '<span class="badge badge-soft">Unknown</span>'
          }
          return badge
        }
      },
      {
        target: -1,
        searchable: false,
        orderable: false,
        render: function (data, type, full, meta) {
          return (
            '<div class="flex items-center gap-3">' +
            '<button class="btn btn-circle btn-text btn-sm" aria-label="View">' +
            '<span class="icon-[tabler--edit] size-4.5"></span>' +
            '</button>' +
            `<div class="dropdown relative inline-flex [--placement:bottom-end]">
            <button type="button" class="dropdown-toggle btn btn-circle btn-text btn-sm" aria-haspopup="menu" aria-expanded="false" aria-label="Dropdown">
            <span class="icon-[tabler--dots-vertical] size-5.5"></span>
            </button>
            <ul class="dropdown-menu dropdown-open:opacity-100 hidden min-w-60" role="menu" aria-orientation="vertical">
            <li><a class="dropdown-item" href="javascript:void(0);">Details</a></li>
            <li><a class="dropdown-item" href="javascript:void(0);">Archive</a></li>
             <li><hr class="border-base-content/15 -mx-2" /></li>
            <li class="delete-record"><a class="dropdown-item text-error" href="javascript:void(0);">Delete</a></li>
            </ul>
            </div>` +
            '</div>'
          )
        }
      }
    ],
    drawCallback: function () {
      if (window.HSStaticMethods) {
        window.HSStaticMethods.autoInit('dropdown')
      }
    }
  })

  // Remove extra button due to dom: 'B', ;
  const buttons = document.querySelectorAll('#dropdown-datatable-with-export .dropdown-menu button')
  document.querySelectorAll('#datatables-dashboard-products .dt-buttons').forEach(buttonContainer => {
    buttonContainer.style.display = 'none'
  })

  buttons.forEach(btn => {
    const type = btn.getAttribute('data-datatable-action-type')
    btn.addEventListener('click', () => dataTable.button(`.buttons-${type}`).trigger())
  })

  const selectStatus = document.getElementById('select-status')
  const selectCategory = document.getElementById('select-category')
  const selectStock = document.getElementById('select-stock')

  function applyFilters() {
    const selectedStatus = selectStatus ? selectStatus.value : 'all'
    const selectedCategory = selectCategory ? selectCategory.value : 'all'
    const selectedStock = selectStock ? selectStock.value : 'all'
    const rows = document.querySelectorAll('#datatables-dashboard-products tbody tr')
    rows.forEach(row => {
      const statusCell = row.querySelector('td:nth-child(8)')
      const categoryCell = row.querySelector('td:nth-child(3)')
      const stockCell = row.querySelector('td:nth-child(4)')
      if (!statusCell || !categoryCell || !stockCell) return
      const statusText = statusCell.textContent.trim()
      const categoryText = categoryCell.textContent.trim()
      // Get stock status from data attribute
      const stockInput = stockCell.querySelector('input[data-stock-status]')
      const stockStatus = stockInput ? stockInput.getAttribute('data-stock-status') : ''

      const statusMatch = selectedStatus === 'all' || statusText === selectedStatus
      const categoryMatch = selectedCategory === 'all' || categoryText === selectedCategory
      const stockMatch = selectedStock === 'all' || stockStatus === selectedStock

      if (statusMatch && categoryMatch && stockMatch) {
        row.style.display = ''
      } else {
        row.style.display = 'none'
      }
    })
  }

  if (selectStatus) selectStatus.addEventListener('change', applyFilters)
  if (selectCategory) selectCategory.addEventListener('change', applyFilters)
  if (selectStock) selectStock.addEventListener('change', applyFilters)

  const dtSelectTable = document.querySelector('#datatables-dashboard-products')
  if (dtSelectTable) {
    dtSelectTable.addEventListener('change', function (event) {
      if (event.target && event.target.classList.contains('row-select-checkbox')) {
        const row = event.target.closest('tr')
        if (event.target.checked) {
          row.classList.add('bg-primary/5')
        } else {
          row.classList.remove('bg-primary/5')
        }
      }
    })
  }
  const selectAllCheckbox = document.getElementById('table-ajax-all')
  if (selectAllCheckbox) {
    selectAllCheckbox.addEventListener('change', function () {
      const checkboxes = dtSelectTable.querySelectorAll('tbody .row-select-checkbox')
      checkboxes.forEach(checkbox => {
        checkbox.checked = selectAllCheckbox.checked
        const row = checkbox.closest('tr')
        if (selectAllCheckbox.checked) {
          row.classList.add('bg-primary/5')
        } else {
          row.classList.remove('bg-primary/5')
        }
      })
    })
  }
  // Attach delete handler after DataTable is initialized
  const userTable = document.querySelector('#datatables-dashboard-products')
  if (userTable) {
    userTable.querySelector('tbody').addEventListener('click', function (event) {
      let target = event.target
      if (
        target.classList.contains('delete-record') ||
        (target.parentElement && target.parentElement.classList.contains('delete-record'))
      ) {
        let row = target.closest('tr')
        if (row) {
          row.remove() // Remove the row from the DOM
        }
      }
    })
  }

  // Charts
  ; (function () {
    // Order Area Chart with gradient
    buildChart('#order-chart', () => ({
      chart: {
        height: 104,
        type: 'area',
        toolbar: {
          show: false
        },
        sparkline: {
          enabled: true
        }
      },
      markers: {
        size: 6,
        colors: 'transparent',
        strokeColors: 'transparent',
        strokeWidth: 4,
        discrete: [
          {
            fillColor: 'var(--color-base-100)',
            seriesIndex: 0,
            dataPointIndex: 6,
            strokeColor: 'var(--color-info)',
            strokeWidth: 2,
            size: 5,
            radius: 8
          }
        ],
        hover: {
          size: 7
        }
      },
      grid: {
        show: false,
        padding: {
          top: 15,
          right: 7,
          left: 0,
          bottom: 0
        }
      },
      colors: ['var(--color-info)'],
      fill: {
        type: 'gradient',
        gradient: {
          shadeIntensity: 1,
          opacityFrom: 0.4,
          gradientToColors: ['var(--color-base-100)'],
          opacityTo: 0.1,
          stops: [0, 100]
        }
      },
      dataLabels: {
        enabled: false
      },
      stroke: {
        width: 2,
        curve: 'smooth'
      },
      series: [
        {
          name: 'Order',
          data: [180, 175, 275, 140, 205, 190, 295]
        }
      ],
      xaxis: {
        show: false,
        lines: {
          show: false
        },
        labels: {
          show: false
        },
        axisBorder: {
          show: false
        }
      },
      yaxis: {
        show: false
      }
    }))

    // Sales Radial Chart
    buildChart('#sales-chart', () => ({
      chart: {
        height: 140,
        width: 140,
        sparkline: {
          enabled: true
        },
        parentHeightOffset: 0,
        type: 'radialBar'
      },
      colors: ['var(--color-accent)'],
      series: [50],
      plotOptions: {
        radialBar: {
          startAngle: -90,
          endAngle: 90,
          hollow: {
            size: '60%'
          },
          track: {
            background: 'color-mix(in oklab, var(--color-base-content) 10%, transparent)'
          },
          dataLabels: {
            name: {
              show: false
            },
            value: {
              fontSize: '18px',
              fontFamily: 'var(--font-sans)',
              color: 'var(--color-base-content)',
              fontWeight: 600,
              offsetY: -5
            }
          }
        }
      },
      stroke: {
        lineCap: 'round'
      },
      grid: {
        show: false,
        padding: {
          left: 0,
          right: 0,
          top: 0,
          bottom: 3
        }
      },
      labels: ['Progress']
    }))

    // New Visitors Bar Chart
    buildChart('#new-visitors-chart', () => ({
      chart: {
        height: 120,
        width: 220,
        parentHeightOffset: 0,
        type: 'bar',
        toolbar: {
          show: false
        }
      },
      plotOptions: {
        bar: {
          barHeight: '75%',
          columnWidth: '54%',
          startingShape: 'rounded',
          endingShape: 'rounded',
          borderRadius: 5,
          distributed: true
        }
      },
      grid: {
        show: false,
        padding: {
          top: -25,
          bottom: -12
        }
      },
      states: {
        hover: {
          filter: {
            type: 'none'
          }
        },
        active: {
          filter: {
            type: 'none'
          }
        }
      },
      colors: [
        'color-mix(in oklab, var(--color-primary) 10%, transparent)',
        'color-mix(in oklab, var(--color-primary) 10%, transparent)',
        'color-mix(in oklab, var(--color-primary) 10%, transparent)',
        'color-mix(in oklab, var(--color-primary) 10%, transparent)',
        'color-mix(in oklab, var(--color-primary) 10%, transparent)',
        'var(--color-primary)',
        'color-mix(in oklab, var(--color-primary) 10%, transparent)'
      ],
      dataLabels: {
        enabled: false
      },
      series: [
        {
          name: 'Visitor',
          data: [40, 95, 60, 45, 90, 50, 75]
        }
      ],
      legend: {
        show: false
      },
      xaxis: {
        categories: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
        axisBorder: {
          show: false
        },
        axisTicks: {
          show: false
        },
        labels: {
          style: {
            colors: 'color-mix(in oklab, var(--color-base-content) 50%, transparent)',
            fontSize: '13px',
            fontFamily: 'var(--font-sans)'
          }
        }
      },
      yaxis: {
        labels: {
          show: false
        }
      }
    }))

    // Activity Area Chart
    buildChart('#activity-chart', () => ({
      chart: {
        height: 110,
        width: 220,
        parentHeightOffset: 0,
        toolbar: {
          show: false
        },
        type: 'area'
      },
      dataLabels: {
        enabled: false
      },
      stroke: {
        width: 2,
        curve: 'smooth'
      },
      series: [
        {
          name: 'Activity',
          data: [15, 22, 17, 39, 12, 35, 25]
        }
      ],
      colors: ['var(--color-error)'],
      fill: {
        type: 'gradient',
        gradient: {
          shadeIntensity: 1,
          opacityFrom: 0.7,
          gradientToColors: ['var(--color-base-100)'],
          opacityTo: 0.2,
          stops: [0, 85, 100]
        }
      },
      grid: {
        show: false,
        padding: {
          top: -20,
          bottom: -8
        }
      },
      legend: {
        show: false
      },
      xaxis: {
        categories: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
        axisBorder: {
          show: false
        },
        axisTicks: {
          show: false
        },
        labels: {
          style: {
            fontSize: '13px',
            colors: 'color-mix(in oklab, var(--color-base-content) 50%, transparent)',
            fontFamily: 'var(--font-sans)'
          }
        }
      },
      yaxis: {
        labels: {
          show: false
        }
      }
    }))

    // Sales Report Chart
    buildChart('#sale-report-chart', () => ({
      chart: {
        height: 380,
        type: 'bar',
        toolbar: {
          show: false
        }
      },
      fill: {
        opacity: 1
      },
      plotOptions: {
        bar: {
          horizontal: true,
          barHeight: '55%',
          distributed: true,
          startingShape: 'rounded',
          borderRadiusApplication: 'end',
          borderRadius: 6,
          dataLabels: {
            position: 'bottom'
          }
        }
      },
      grid: {
        strokeDashArray: 10,
        borderColor: 'color-mix(in oklab, var(--color-base-content) 20%, transparent)',
        xaxis: {
          lines: {
            show: true
          }
        },
        yaxis: {
          lines: {
            show: false
          }
        },
        padding: {
          top: -35,
          bottom: -12
        }
      },
      colors: [
        'color-mix(in oklab, var(--color-primary) 20%, var(--color-base-100))',
        'color-mix(in oklab, var(--color-success) 20%, var(--color-base-100))',
        'color-mix(in oklab, var(--color-info) 20%, var(--color-base-100))',
        'color-mix(in oklab, var(--color-secondary) 20%, var(--color-base-100))',
        'color-mix(in oklab, var(--color-error) 20%, var(--color-base-100))',
        'color-mix(in oklab, var(--color-accent) 20%, var(--color-base-100))'
      ],
      fill: {
        opacity: [1, 1, 1, 1, 1, 1]
      },
      dataLabels: {
        enabled: true,
        offsetX: 25,
        style: {
          colors: [
            'var(--color-primary)',
            'var(--color-success)',
            'var(--color-info)',
            'var(--color-secondary)',
            ' var(--color-error)',
            'var(--color-accent)'
          ],
          fontWeight: 400,
          fontSize: '14px',
          fontFamily: 'var(--font-sans)'
        },
        formatter: function (val, opt) {
          return val
        },
        dropShadow: {
          enabled: false
        }
      },
      labels: ['18520', '16520', '13900', '10200', '7600', '3650'],
      series: [
        {
          name: 'Total',
          data: [18520, 16520, 13900, 10200, 7600, 3650]
        }
      ],

      xaxis: {
        categories: ['US', 'IN', 'CA', 'JA', 'AU', 'NZ'],
        stepSize: 4000,
        axisBorder: {
          show: false
        },
        axisTicks: {
          show: false
        },
        labels: {
          style: {
            colors: 'color-mix(in oklab, var(--color-base-content) 30%, transparent)',
            fontFamily: 'var(--font-sans)',
            fontSize: '14px'
          },
          formatter: value => (value >= 1000 ? `${value / 1000}K` : value)
        }
      },
      yaxis: {
        max: 20000,
        tickAmount: 6,
        labels: {
          style: {
            colors: 'color-mix(in oklab, var(--color-base-content) 30%, transparent)',
            fontFamily: 'var(--font-sans)',
            fontSize: '14px'
          }
        }
      },
      states: {
        hover: {
          filter: {
            type: 'none'
          }
        }
      },
      tooltip: {
        enabled: true,
        y: {
          formatter: value => `$${value >= 1000 ? `${value / 1000}K` : value}`
        },
        custom: function (props) {
          // Correctly accessing categories from xaxis
          const { categories } = props.ctx.opts.xaxis
          const { dataPointIndex } = props
          const title = categories[dataPointIndex]
          const newTitle = `${title}`

          // Call the buildTooltip function and pass in the relevant options
          return buildTooltip(props, {
            title: newTitle,
            hasTextLabel: true,
            labelDivider: ':',
            seriesExtClasses: 'gap-2'
          })
        }
      },

      legend: {
        show: false
      }
    }))

    // Online Sales Chart
    buildChart('#online-sales-chart', () => ({
      series: [
        {
          name: 'Sales',
          data: [21, 30, 22, 42, 26, 35, 29]
        }
      ],
      chart: {
        height: 180,
        parentHeightOffset: 0,
        parentWidthOffset: 0,
        toolbar: {
          show: false
        },
        type: 'area'
      },
      dataLabels: {
        enabled: false
      },
      stroke: {
        width: 3,
        curve: 'smooth'
      },
      legend: {
        show: false
      },
      markers: {
        size: 6,
        colors: 'transparent',
        strokeColors: 'transparent',
        strokeWidth: 4,
        discrete: [
          {
            fillColor: 'var(--color-base-100)',
            seriesIndex: 0,
            dataPointIndex: 6,
            strokeColor: 'var(--color-primary)',
            strokeWidth: 2,
            size: 6,
            radius: 8
          }
        ],
        offsetX: -1,
        hover: {
          size: 7
        }
      },
      colors: ['var(--color-primary)'],
      fill: {
        type: 'gradient',
        gradient: {
          shadeIntensity: 1,
          opacityFrom: 0.3,
          gradientToColors: ['var(--color-base-100)'],
          opacityTo: 0.3,
          stops: [0, 100]
        }
      },
      grid: {
        show: false
      },
      xaxis: {
        categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
        axisBorder: {
          show: false
        },
        axisTicks: {
          show: false
        },
        labels: {
          show: true,
          style: {
            fontSize: '13px',
            fontFamily: 'var(--font-sans)',
            colors: 'color-mix(in oklab, var(--color-base-content) 50%, transparent)'
          }
        }
      },
      yaxis: {
        labels: {
          show: false
        },
        min: 10,
        max: 50,
        tickAmount: 4
      }
    }))

    // Daily Sales Bar Chart
    buildChart('#daily-sales-chart', () => ({
      chart: {
        height: 164,
        parentHeightOffset: 0,
        type: 'bar',
        toolbar: {
          show: false
        }
      },
      tooltip: {
        custom: function (props) {
          // Correctly accessing categories from xaxis
          const { categories } = props.ctx.opts.xaxis
          const { dataPointIndex } = props

          // Call the buildTooltip function and pass in the relevant options
          return buildTooltip(props, {
            title: categories[dataPointIndex],
            hasTextLabel: true,
            labelDivider: ':',
            seriesExtClasses: 'gap-2'
          })
        }
      },
      plotOptions: {
        bar: {
          barHeight: '100%',
          columnWidth: '12px',
          startingShape: 'rounded',
          endingShape: 'rounded',
          borderRadius: 6,
          colors: {
            backgroundBarColors: ['color-mix(in oklab, var(--color-primary) 20%, transparent)'],
            backgroundBarRadius: 6
          }
        }
      },
      colors: ['var(--color-primary)'],
      grid: {
        show: false,
        padding: {
          top: -30,
          left: -16,
          bottom: 0,
          right: -6
        }
      },
      dataLabels: {
        enabled: false
      },
      series: [
        {
          name: 'Sales',
          data: [50, 35, 65, 45, 68, 80, 50]
        }
      ],
      legend: {
        show: false
      },
      xaxis: {
        categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
        axisBorder: {
          show: false
        },
        axisTicks: {
          show: false
        },
        labels: {
          show: true,
          style: {
            fontSize: '13px',
            fontFamily: 'var(--font-sans)',
            colors: 'color-mix(in oklab, var(--color-base-content) 50%, transparent)'
          }
        }
      },
      yaxis: {
        labels: {
          show: false
        }
      }
    }))
  })()
})
